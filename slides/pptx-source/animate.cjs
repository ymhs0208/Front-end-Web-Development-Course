// Post-process the saved deck: CJK theme fonts, zh-TW language tags, outlined titles,
// slide transitions, and PowerPoint entrance/motion animations (<p:timing>) from PLAN.
const fs = require("fs");
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));

const INK = "1B1D3A";
const LN = `<a:ln w="19050"><a:solidFill><a:srgbClr val="${INK}"/></a:solidFill></a:ln>`;
const SHDW = `<a:effectLst><a:outerShdw blurRad="0" dist="63500" dir="2700000" algn="tl" rotWithShape="0"><a:srgbClr val="${INK}"/></a:outerShdw></a:effectLst>`;
const FONT = "Microsoft JhengHei";
const OUTLINED = ["聽過", "認得"]; // big yellow words on the statement slide get the title outline too
const DUR = { fade: 500, float: 500, zoom: 400, bob: 0 };
const STEP_PAUSE = 350; // ms between automatic steps

// Outline (+ hard shadow) on every run of a title placeholder / named text shape.
function outlineRuns(chunk, withShadow) {
  return chunk.replace(/(<a:(?:rPr|defRPr)\b[^>]*[^/]>)(<a:solidFill>.*?<\/a:solidFill>)/g,
    (_, open, fill) => open + LN + fill + (withShadow ? SHDW : ""));
}

function styleSlide(xml) {
  return xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g, (sp) => {
    if (/type="title"/.test(sp)) return outlineRuns(sp, true);
    const name = (sp.match(/<p:cNvPr id="\d+" name="([^"]*)"/) || [])[1];
    if (OUTLINED.includes(name)) return outlineRuns(sp, false);
    return sp;
  });
}

function timing(xml, steps, slideNo) {
  const ids = {};
  for (const m of xml.matchAll(/<p:cNvPr id="(\d+)" name="([^"]*)"/g)) ids[m[2]] = m[1];
  const sp = xml.match(/<p:cNvPr id="(\d+)" name="[^"]*"><\/p:cNvPr><p:cNvSpPr\/><p:nvPr><p:ph[^>]*type="title"/);
  if (sp) ids.TITLE = sp[1];
  const isPic = (id) => new RegExp(`<p:pic>\\s*<p:nvPicPr>\\s*<p:cNvPr id="${id}"`).test(xml);

  let n = 2;
  const id = () => ++n;
  const tgt = (spid) => `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`;
  const set = (spid) => `<p:set><p:cBhvr><p:cTn id="${id()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>${tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`;
  const fade = (spid, dur) => `<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${id()}" dur="${dur}"/>${tgt(spid)}</p:cBhvr></p:animEffect>`;
  const val = (v) => (typeof v === "number" ? `<p:fltVal val="${v}"/>` : `<p:strVal val="${v}"/>`);
  const anim = (spid, attr, from, to, dur) => `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${id()}" dur="${dur}" fill="hold"/>${tgt(spid)}<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val>${val(from)}</p:val></p:tav><p:tav tm="100000"><p:val>${val(to)}</p:val></p:tav></p:tavLst></p:anim>`;

  const built = new Set();
  function effect(kind, spid, delay, nodeType) {
    const d = DUR[kind];
    let head, body;
    if (kind === "fade") {
      head = `presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0"`;
      body = set(spid) + fade(spid, d);
    } else if (kind === "float") {
      head = `presetID="42" presetClass="entr" presetSubtype="0" fill="hold" grpId="0"`;
      body = set(spid) + fade(spid, d) + anim(spid, "ppt_x", "#ppt_x", "#ppt_x", d) + anim(spid, "ppt_y", "#ppt_y+.06", "#ppt_y", d);
    } else if (kind === "zoom") {
      head = `presetID="53" presetClass="entr" presetSubtype="16" fill="hold" grpId="0"`;
      body = set(spid) + anim(spid, "ppt_w", 0, "#ppt_w", d) + anim(spid, "ppt_h", 0, "#ppt_h", d) + fade(spid, d);
    } else if (kind === "bob") {
      // Gentle up-down hop, repeated until the end of the slide.
      head = `presetID="0" presetClass="path" presetSubtype="0" accel="50000" decel="50000" repeatCount="indefinite" autoRev="1" fill="hold" grpId="1"`;
      body = `<p:animMotion origin="layout" path="M 0 0 L 0 -0.012 E" pathEditMode="relative" rAng="0" ptsTypes="AA"><p:cBhvr><p:cTn id="${id()}" dur="350" fill="hold"/>${tgt(spid)}<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr><p:rCtr x="0" y="0"/></p:animMotion>`;
    } else throw new Error(`unknown effect ${kind}`);
    if (kind !== "bob" && !isPic(spid)) built.add(spid);
    const cid = id();
    return `<p:par><p:cTn id="${cid}" ${head} nodeType="${nodeType}"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst>${body}</p:childTnLst></p:cTn></p:par>`;
  }

  // Click pars, each holding time pars (one per "auto"/"click"/"after" step).
  // No clicking while presenting: every "click" step plays by itself after the previous one, with a short pause.
  const autoSteps = steps.map((step) => step.on === "click"
    ? { ...step, on: "after", fx: step.fx.map(([kind, names, delay]) => [kind, names, delay + STEP_PAUSE]) }
    : step);
  const clicks = [];
  for (const step of autoSteps) {
    if (step.on === "after" && clicks.length) clicks[clicks.length - 1].push(step);
    else clicks.push([step]);
  }
  const clickXml = clicks.map((group) => {
    const first = group[0];
    const outerId = id();
    let t = 0;
    const timeXml = group.map((step) => {
      const parId = id();
      const nodeFirst = step.on === "click" ? "clickEffect" : "afterEffect";
      let end = 0, k = 0;
      const fx = step.fx.map(([kind, names, delay]) => names.map((name) => {
        const spid = ids[name];
        if (!spid) throw new Error(`slide ${slideNo}: no shape named ${name}`);
        end = Math.max(end, delay + DUR[kind]);
        return effect(kind, spid, delay, k++ === 0 ? nodeFirst : "withEffect");
      }).join("")).join("");
      const xmlPar = `<p:par><p:cTn id="${parId}" fill="hold"><p:stCondLst><p:cond delay="${t}"/></p:stCondLst><p:childTnLst>${fx}</p:childTnLst></p:cTn></p:par>`;
      t += end;
      return xmlPar;
    }).join("");
    const cond = first.on !== "click"
      ? `<p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>`
      : `<p:cond delay="indefinite"/>`;
    return `<p:par><p:cTn id="${outerId}" fill="hold"><p:stCondLst>${cond}</p:stCondLst><p:childTnLst>${timeXml}</p:childTnLst></p:cTn></p:par>`;
  }).join("");

  const bld = [...built].map((s) => `<p:bldP spid="${s}" grpId="0" animBg="1"/>`).join("");
  return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${clickXml}</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>${bld ? `<p:bldLst>${bld}</p:bldLst>` : ""}</p:timing>`;
}

exports.animate = async function animate(file, plan) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));

  // Theme: East Asian + Traditional Chinese script fonts → Microsoft JhengHei.
  const themePath = "ppt/theme/theme1.xml";
  let theme = await zip.file(themePath).async("string");
  theme = theme.replace(/<a:ea typeface=""\/>/g, `<a:ea typeface="${FONT}"/>`)
    .replace(/<a:font script="Hant" typeface="[^"]*"\/>/g, `<a:font script="Hant" typeface="${FONT}"/>`);
  zip.file(themePath, theme);

  // Layouts: zh-TW language + outlined title placeholder.
  for (const p of Object.keys(zip.files).filter((f) => /^ppt\/slideLayouts\/slideLayout\d+\.xml$/.test(f))) {
    let x = await zip.file(p).async("string");
    zip.file(p, styleSlide(x.replace(/ lang="en-US"/g, ' lang="zh-TW" altLang="en-US"')));
  }

  // Slides: language, outlines, push transition, animations.
  for (let i = 0; i < plan.length; i++) {
    const p = `ppt/slides/slide${i + 1}.xml`;
    let x = await zip.file(p).async("string");
    x = styleSlide(x.replace(/ lang="en-US"/g, ' lang="zh-TW" altLang="en-US"'));
    const trans = `<p:transition spd="med"><p:push dir="l"/></p:transition>`;
    x = x.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + trans + timing(x, plan[i], i + 1));
    zip.file(p, x);
  }
  // Drop folder entries (cloud services choke on them).
  for (const f of Object.keys(zip.files)) if (zip.files[f].dir) delete zip.files[f];
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
};
