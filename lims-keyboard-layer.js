(()=>{

const CONFIG={
  version:"2026.11.27.2",
  timings:{
    timeout:5000,
    interval:50,
    notice:6000,
    formInput:100
  },
  selectors:{
    tabPatient:"td#tabPatient",
    tabEpj:"td#tabEpj",
    tabSvar:"td#tabSvar",

    problemList:'button.powerbutton[onclick^="listpt("]',
    obsList:'button.powerbutton[onclick^="obslist("]',
    contextText:"body > b > span",
    problemRow:"body form table tr table tr#dt-0",
    problemRows:'body form table tr table tr[id^="dt-"]',
    newNote:'input.Button[value="Nyt notat"]',
    activePatients:"select#ASKPOOL",

    treeLab:"input.TreeLab",
    treeAll:'button.powerbutton[onclick*="treeData.explode("]',
    treeItem:"td.TreeUrl",
    treeParent:"td.TreeParent",
    statusOverview:"td#row2.TreeUrl",

    obsCheckbox:'form table tr table tr input[type="checkbox"]',
    removeMarked:'input[value="Fjern markerede"]',

    epjNote:"div#note.noteDiv",
    richFrame:"iframe#richFrame",
    noteSign:"input#sign",
    noteOkActive:"#OKACTIVE",
    greenApproval:"input#K1OK",
    greenSign:"input#K1SIGN",
    greenApproval2:"input#K2OK",
    greenSign2:"input#K2SIGN",
    status:"#STATUS",
    formType:"#SCH",
    formOk:"#OK",
    newFormLabel:"table div"
  },
  frames:{
    epjPanel:"EPJpanel",
    context:"Context"
  },
  labels:{
    forms:"Skemaer",
    newForm:"Nyt skema",
    newNote:"Nyt notat",
    greenForm:"Grønt skema",
    statusFolder:"Status",
    statusOverview:"Oversigt",
    removeMarked:"Fjern markerede"
  },
  values:{
    defaultInitials:"MAT",
    editorForm:"editForm"
  },
  storage:{
    initials:"lims-keyboard-layer-obs-initials"
  }
};

const S=CONFIG.selectors;
const L=CONFIG.labels;
const INSTALL_KEY="__limsKeyboardLayer";
const HELP_ID="lims-keyboard-layer-help";
const COMPACT_HELP_ID="lims-keyboard-layer-compact-help";
const HELP_STYLES={
  panel:{
    border:"1px solid #b8c3cf",
    borderRadius:"8px",
    background:"#fff",
    color:"#263442",
    font:'12px/1.3 "Segoe UI",Arial,sans-serif',
    boxShadow:"0 3px 12px #1b2d4226,0 1px 3px #1b2d4214"
  },
  keys:{
    display:"inline-block",
    flex:"none",
    padding:"1px 5px",
    border:"1px solid #ccd5df",
    borderRadius:"4px",
    background:"#fff",
    color:"#30475e",
    font:'600 11px/18px Consolas,"Courier New",monospace',
    boxShadow:"0 1px 0 #dce3eb",
    whiteSpace:"nowrap"
  },
  icon:{
    width:"22px",
    height:"22px",
    display:"grid",
    placeItems:"center",
    flex:"none",
    border:"0",
    borderRadius:"4px",
    padding:"0",
    background:"#f3f5f8",
    color:"#617184",
    font:'18px/1 "Segoe UI",Arial,sans-serif',
    cursor:"pointer"
  }
};
const CONTEXT_COPY_ID="lims-keyboard-layer-context-copy";
const ALIAS_KEY="lims-keyboard-layer-aliases-v1";
let aliasData=loadAliasData();

function validateAliasRows(rows){
  const entries=new Map();
  for(const row of rows){
    if(!Array.isArray(row)||row.length!==2)throw new Error("CSV skal have to kolonner: alias og name/navn");
    const [alias,name]=row.map(value=>String(value).trim());
    if(!alias||!name||alias.length>100||name.length>300)throw new Error("Tomt eller for langt alias/navn");
    if(entries.has(alias))throw new Error("CSV indeholder dublerede aliaser");
    entries.set(alias,name);
  }
  if(!entries.size)throw new Error("Navnelisten er tom");
  return [...entries];
}

function loadAliasData(){
  try{
    const data=JSON.parse(localStorage.getItem(ALIAS_KEY));
    if(!data)return null;
    return {entries:validateAliasRows(data.entries),date:String(data.date||"")};
  }catch{
    return null;
  }
}

function parseAliasCsv(text){
  text=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
  const header=text.split("\n")[0];
  const delimiter=header.includes(";") ? ";" : ",";
  const rows=[];
  let row=[],field="",quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"'&&text[i+1]==='"'){field+='"';i++;}
      else if(c==='"'){quoted=false;closed=true;}
      else field+=c;
    }else if(c===delimiter||c==="\n"){
      row.push(field);field="";closed=false;
      if(c==="\n"){
        if(row.some(value=>value.trim()))rows.push(row);
        row=[];
      }
    }else if(c==='"'&&!field&&!closed){quoted=true;}
    else{
      if(closed)throw new Error("Ugyldig CSV efter anførselstegn");
      field+=c;
    }
  }
  if(quoted)throw new Error("Uafsluttet anførselstegn i CSV");
  row.push(field);
  if(row.some(value=>value.trim()))rows.push(row);
  const columns=rows.shift()?.map(value=>value.trim().toLowerCase());
  const aliasIndex=columns?.indexOf("alias");
  const nameIndex=columns?.findIndex(column=>["name","navn"].includes(column));
  if(columns?.length!==2||aliasIndex<0||nameIndex<0){
    throw new Error("CSV skal have kolonnerne Navn og Alias");
  }
  if(rows.some(row=>row.length!==2))throw new Error("CSV skal have præcis to kolonner");
  return validateAliasRows(rows.map(row=>[row[aliasIndex],row[nameIndex]]));
}

function addAliasImport(panel){
  const section=document.createElement("div");
  Object.assign(section.style,{
    marginTop:"12px",
    padding:"10px",
    border:"1px solid #e1e7ee",
    borderRadius:"5px",
    background:"#f3f5f8"
  });
  const button=document.createElement("button");
  button.type="button";
  button.textContent="Importér/opdatér navneliste";
  Object.assign(button.style,{
    padding:"5px 9px",
    marginBottom:"6px",
    border:"1px solid #ccd5df",
    borderRadius:"4px",
    background:"#fff",
    color:"#30475e",
    font:"inherit",
    fontWeight:"600",
    cursor:"pointer"
  });
  const input=document.createElement("input");
  input.type="file";
  input.accept=".csv,text/csv";
  input.hidden=true;
  const status=document.createElement("div");
  const render=()=>{
    status.textContent=aliasData
      ? `${aliasData.entries.length} navne · Indlæst ${aliasData.date}`
      : "Ingen navneliste indlæst";
  };
  const hint=document.createElement("div");
  hint.textContent="UTF-8 CSV: Navn,Alias. Gemmes i denne browser. Filen sendes ikke til en server.";
  Object.assign(hint.style,{
    marginTop:"4px",
    color:"#617184",
    lineHeight:"1.4"
  });
  button.onclick=()=>input.click();
  input.onchange=async()=>{
    const file=input.files[0];
    if(!file)return;
    button.disabled=true;
    try{
      if(file.size>1000000)throw new Error("CSV må højst fylde 1 MB");
      const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
      const next={entries:parseAliasCsv(text),date:new Date().toLocaleString("da-DK")};
      localStorage.setItem(ALIAS_KEY,JSON.stringify(next));
      aliasData=next;
      rightFrame()?.contentWindow?.[INSTALL_KEY]?.refreshAliases?.();
      render();
      showNotice("Navneliste importeret og gemt","success");
    }catch{
      showNotice("Import mislykkedes. Kontrollér UTF-8 CSV med Navn,Alias, unikke aliaser og browserens lageradgang. Den tidligere liste er bevaret.","error");
    }finally{
      input.value="";
      button.disabled=false;
    }
  };
  render();
  section.append(button,input,status,hint);
  panel.appendChild(section);
}

function observeAliases(win){
  if(win.frameElement?.id!=="RightPanel")return {refresh:()=>{},stop:()=>{}};
  const doc=win.document,changed=new Map();
  const observer=new win.MutationObserver(()=>refresh());
  const refresh=()=>{
    observer.disconnect();
    const names=new Map(aliasData?.entries||[]);
    for(const [span,state] of changed){
      if(!span.isConnected){changed.delete(span);continue;}
      if(span.textContent!==state.display){changed.delete(span);continue;}
      span.textContent=state.original;
      if(state.title===null)span.removeAttribute("title");
      else span.setAttribute("title",state.title);
      changed.delete(span);
    }
    for(const span of doc.querySelectorAll('form table div[id^="dt-"][id$="-7"] > span')){
      if(!/^dt-\d+-7$/.test(span.parentElement.id)||span.children.length)continue;
      if(win.getComputedStyle(span).color!=="rgb(202, 202, 202)")continue;
      const original=span.textContent,name=names.get(original.trim());
      if(!name)continue;
      const title=span.getAttribute("title");
      changed.set(span,{original,title,display:name});
      span.textContent=name;
      span.title=[title,`Alias: ${original.trim()}`].filter(Boolean).join(" · ");
    }
    observer.observe(doc.documentElement,{childList:true,subtree:true,characterData:true});
  };
  refresh();
  return {refresh,stop:()=>{
    observer.disconnect();
    for(const [span,state] of changed){
      if(span.textContent!==state.display)continue;
      span.textContent=state.original;
      if(state.title===null)span.removeAttribute("title");
      else span.setAttribute("title",state.title);
    }
    changed.clear();
  }};
}

const leftFrame=()=>document.querySelector("iframe#LeftPanel");
const leftDoc=()=>leftFrame()?.contentDocument;

const rightFrame=()=>document.querySelector("iframe#RightPanel");

let lastTreeItem=null;
let lastProblemRow=null;
let sessionInitials=CONFIG.values.defaultInitials;

function getInitials(){
  try{
    return localStorage.getItem(CONFIG.storage.initials)?.trim() ||
      sessionInitials;
  }catch{
    return sessionInitials;
  }
}

function changeInitials(){
  const entered=window.prompt(
    "Gemte initialer:",
    getInitials()
  );

  if(entered===null)return;

  const initials=entered.trim().toUpperCase();

  if(!initials){
    throw new Error("Initialer må ikke være tomme");
  }

  if(initials.length>10){
    throw new Error("Initialer må højst være 10 tegn");
  }

  sessionInitials=initials;

  try{
    localStorage.setItem(CONFIG.storage.initials,initials);
  }catch{}

  showNotice(`Initialer er sat til ${initials}`,"success");
}

function waitUntil(
  check,
  description,
  timeout=CONFIG.timings.timeout,
  interval=CONFIG.timings.interval
){
  return new Promise((resolve,reject)=>{
    const start=Date.now();
    let lastError=null;

    const timer=setInterval(()=>{
      try{
        const result=check();

        if(result){
          clearInterval(timer);
          resolve(result);
          return;
        }
      }catch(err){
        lastError=err;
      }

      if(Date.now()-start>timeout){
        clearInterval(timer);
        const detail=lastError?.message
          ? `; last error: ${lastError.message}`
          : "";

        reject(new Error(
          `Timeout waiting for ${description}${detail}`
        ));
      }
    },interval);
  });
}

function findFrame(win,predicate){
  try{
    for(const frame of win.document.querySelectorAll("iframe")){
      try{
        if(predicate(frame))return frame;
      }catch{}

      try{
        const found=findFrame(frame.contentWindow,predicate);
        if(found)return found;
      }catch{}
    }
  }catch{}

  return null;
}

const isVisible=el=>!!el&&el.offsetParent!==null;

function showNotice(message,tone="error"){
  const id="lims-keyboard-layer-notice";
  let notice=document.getElementById(id);

  if(!notice){
    notice=document.createElement("div");
    notice.id=id;
    Object.assign(notice.style,{
      position:"fixed",
      right:"16px",
      bottom:"16px",
      zIndex:"2147483647",
      maxWidth:"420px",
      padding:"10px 12px",
      borderRadius:"4px",
      color:"white",
      font:"13px/1.4 sans-serif",
      boxShadow:"0 2px 8px rgba(0,0,0,.35)"
    });
    (document.body||document.documentElement).appendChild(notice);
  }

  notice.style.background=tone==="error" ? "#8b1e1e" : "#245b35";
  notice.textContent=message;

  clearTimeout(notice.__limsTimer);
  notice.__limsTimer=setTimeout(()=>{
    notice.remove();
  },CONFIG.timings.notice);
}

async function writeClipboardText(text,doc){
  try{
    if(!window.navigator.clipboard?.writeText){
      throw new Error("Clipboard API unavailable");
    }

    await window.navigator.clipboard.writeText(text);
    return;
  }catch(clipboardError){
    const area=doc.createElement("textarea");
    area.value=text;
    area.setAttribute("readonly","");
    Object.assign(area.style,{
      position:"fixed",
      left:"-9999px",
      opacity:"0"
    });
    doc.body.appendChild(area);
    area.select();

    const copied=doc.execCommand("copy");
    area.remove();

    if(!copied){
      throw clipboardError;
    }
  }
}

async function copyContextText(){
  const frame=findFrame(
    window,
    candidate=>candidate.id===CONFIG.frames.context
  );
  const doc=frame?.contentDocument;
  const element=doc?.querySelector(S.contextText);

  if(!element){
    throw new Error("Could not find Context text");
  }

  const text=(element.textContent||"").replace(/\u00a0+$/,"");

  if(!text){
    throw new Error("Context text is empty");
  }

  await writeClipboardText(text,doc);
  showNotice("CPR-nummer kopieret","success");
}

function observeContextCopyButton(win){
  if(win.frameElement?.id!==CONFIG.frames.context){
    return {refresh:()=>{},stop:()=>{}};
  }

  const doc=win.document;
  let button=null;
  const observer=new win.MutationObserver(()=>refresh());
  const refresh=()=>{
    observer.disconnect();
    const element=doc.querySelector(S.contextText);
    const existing=doc.getElementById(CONTEXT_COPY_ID);

    if(existing&&existing.previousElementSibling!==element){
      existing.remove();
    }

    if(element&&!doc.getElementById(CONTEXT_COPY_ID)){
      button=doc.createElement("button");
      button.id=CONTEXT_COPY_ID;
      button.type="button";
      button.title="Kopiér CPR-nummer";
      button.setAttribute("aria-label","Kopiér CPR-nummer");
      Object.assign(button.style,{
        position:"relative",
        display:"inline-block",
        width:"20px",
        height:"20px",
        marginLeft:"4px",
        padding:"0",
        border:"0",
        background:"transparent",
        color:"#444",
        cursor:"pointer",
        verticalAlign:"middle"
      });

      const back=doc.createElement("span");
      const front=doc.createElement("span");
      for(const sheet of [back,front]){
        Object.assign(sheet.style,{
          position:"absolute",
          width:"8px",
          height:"10px",
          border:"1px solid currentColor",
          borderRadius:"1px",
          background:"white",
          boxSizing:"border-box"
        });
      }
      Object.assign(back.style,{left:"5px",top:"4px"});
      Object.assign(front.style,{left:"8px",top:"7px"});
      button.append(back,front);
      button.addEventListener("click",async e=>{
        e.preventDefault();
        e.stopPropagation();
        try{
          const action=win.top?.[INSTALL_KEY]?.copyContextText;
          if(typeof action!=="function")throw new Error("Copy action unavailable");
          await action();
        }catch(err){
          console.error("Could not copy CPR number:",err);
          win.top?.[INSTALL_KEY]?.showNotice?.(
            err?.message||String(err),
            "error"
          );
        }
      });
      element.insertAdjacentElement("afterend",button);
    }

    observer.observe(doc.documentElement,{
      childList:true,
      subtree:true
    });
  };

  refresh();
  return {refresh,stop:()=>{
    observer.disconnect();
    button?.remove();
  }};
}

async function activateLeftTab(tabSelector,ready,description){
  const tab=document.querySelector(tabSelector);

  if(!tab){
    throw new Error(`Could not find tab ${tabSelector}`);
  }

  const wasActive=tab.classList.contains("tabDown");
  const oldDoc=leftDoc();

  if(!wasActive){
    tab.click();
  }

  return waitUntil(()=>{
    const frame=leftFrame();
    const doc=frame?.contentDocument;

    if(!doc || (!wasActive&&doc===oldDoc))return null;

    return ready ? ready(doc,frame.contentWindow) : doc;
  },description||`tab ${tabSelector}`);
}

function activateLeftControl(tabSelector,controlSelector,description){
  return activateLeftTab(
    tabSelector,
    doc=>{
      const control=doc.querySelector(controlSelector);
      return isVisible(control) ? control : null;
    },
    description||controlSelector
  );
}

function getProblemRow(){
  return rightFrame()?.contentDocument?.querySelector(S.problemRow) || null;
}

function getProblemRows(){
  return [
    ...(rightFrame()?.contentDocument?.querySelectorAll(S.problemRows)||[])
  ].filter(isVisible);
}

function focusProblemRow(row){
  if(!row)return false;

  if(lastProblemRow && lastProblemRow!==row){
    lastProblemRow.style.outline="";
    lastProblemRow.style.outlineOffset="";
  }

  row.tabIndex=-1;
  row.style.outline="2px solid";
  row.style.outlineOffset="-2px";

  rightFrame()?.contentWindow?.focus();
  row.scrollIntoView({block:"nearest"});
  row.focus();

  lastProblemRow=row;
  return true;
}

function activateProblemRow(row){
  const target=row.matches("[onclick]")
    ? row
    : row.querySelector(
      'td[onclick],a[href],button,input[type="button"],input[type="submit"]'
    );

  if(!target){
    showNotice("Could not find clickable patient cell","error");
    return false;
  }

  target.click();
  return true;
}

function handleProblemKeys(e){
  if(e.altKey || e.ctrlKey || e.shiftKey || e.metaKey)return false;

  const doc=rightFrame()?.contentDocument;
  const active=doc?.activeElement;

  if(!active?.matches(S.problemRows))return false;

  if(e.key==="ArrowDown" || e.key==="ArrowUp"){
    const rows=getProblemRows();
    const index=rows.indexOf(active);

    if(index===-1)return false;

    const step=e.key==="ArrowDown" ? 1 : -1;
    const nextIndex=Math.max(
      0,
      Math.min(rows.length-1,index+step)
    );

    e.preventDefault();
    e.stopImmediatePropagation();
    focusProblemRow(rows[nextIndex]);
    return true;
  }

  if(e.key!=="Enter" || !activateProblemRow(active))return false;

  e.preventDefault();
  e.stopImmediatePropagation();
  return true;
}

async function openProblemList(){
  const oldDoc=rightFrame()?.contentDocument || null;
  const oldRow=getProblemRow();
  const control=await activateLeftControl(
    S.tabPatient,
    S.problemList,
    "Problemliste button"
  );

  control.click();

  const row=await waitUntil(()=>{
    const doc=rightFrame()?.contentDocument;
    const current=getProblemRow();

    return (
      isVisible(current) &&
      (doc!==oldDoc || current!==oldRow)
    ) ? current : null;
  },"fresh Problemliste patient row");

  focusProblemRow(row);
}

async function expandTreeAll(tabSelector){
  const treeAll=await activateLeftControl(
    tabSelector,
    S.treeAll,
    "TreeAll button"
  );

  treeAll.click();
  return treeAll;
}

function waitForLeftDocumentReplacement(oldDoc){
  return waitUntil(()=>{
    const doc=leftDoc();
    return doc&&doc!==oldDoc ? doc : null;
  },"LeftPanel reload");
}

function getEpjFrame(){
  return findFrame(
    window,
    frame=>frame.id===CONFIG.frames.epjPanel
  );
}

function waitForEpjControl(
  selector,
  description,
  differentFrom=null
){
  return waitUntil(()=>{
    const frame=getEpjFrame();
    const control=frame?.contentDocument?.querySelector(selector);

    return (
      isVisible(control) &&
      (!differentFrom || control!==differentFrom)
    ) ? {frame,control} : null;
  },description||selector);
}

async function clickVisibleText(
  selector,
  text,
  getDocument,
  ancestorSelector=null
){
  const element=await waitUntil(()=>{
    const doc=getDocument();

    return [...(doc?.querySelectorAll(selector)||[])]
      .find(el=>(
        isVisible(el) &&
        el.textContent.trim()===text &&
        (!ancestorSelector || el.closest(ancestorSelector))
      )) || null;
  },`visible text "${text}"`);

  element.scrollIntoView({block:"nearest"});
  element.click();
  return element;
}

function getObsState(){
  const frame=rightFrame();
  const doc=frame?.contentDocument;

  const checkboxes=[
    ...(doc?.querySelectorAll(S.obsCheckbox)||[])
  ];

  const active=doc?.activeElement;
  const index=checkboxes.indexOf(active);

  return {
    frame,
    doc,
    checkboxes,
    active,
    index
  };
}

function waitForObsRefresh(oldCheckbox){
  return waitUntil(()=>{
    const {checkboxes}=getObsState();

    return (
      checkboxes.length &&
      checkboxes[0]!==oldCheckbox
    ) ? checkboxes : null;
  },"Obs-list refresh");
}

function focusObsCheckbox(checkbox){
  if(!checkbox)return;

  rightFrame()?.contentWindow?.focus();

  checkbox.scrollIntoView({
    block:"nearest"
  });

  checkbox.focus();
}

function getVisibleTreeItems(){
  return [...(leftDoc()?.querySelectorAll(S.treeItem)||[])]
    .filter(isVisible);
}

function focusTreeItem(item){
  if(!item)return false;

  if(lastTreeItem && lastTreeItem!==item){
    lastTreeItem.style.outline="";
  }

  item.tabIndex=-1;
  item.style.outline="2px solid";

  leftFrame()?.contentWindow?.focus();
  item.focus();

  lastTreeItem=item;

  return true;
}

async function focusFirstSvarItem(){
  const item=await waitUntil(()=>{
    return getVisibleTreeItems()[0] || null;
  },"first visible Svar sample");

  focusTreeItem(item);
}

async function focusFirstEpjForm(){
  const item=await waitUntil(()=>{
    const parents=[...(leftDoc()?.querySelectorAll(S.treeParent)||[])];
    const forms=parents.find(el=>el.textContent.trim()===L.forms);
    const row=forms?.closest("tr")?.nextElementSibling;
    const first=row?.querySelector(S.treeItem);

    return isVisible(first) ? first : null;
  },`first EPJ item beneath "${L.forms}"`);

  focusTreeItem(item);
}

function handleTreeKeys(e){
  if(e.altKey || e.ctrlKey || e.shiftKey || e.metaKey)return false;

  const doc=leftDoc();
  const active=doc?.activeElement;

  if(!active?.matches(S.treeItem))return false;

  const items=getVisibleTreeItems();
  const index=items.indexOf(active);

  if(e.key==="ArrowDown"){
    e.preventDefault();
    e.stopImmediatePropagation();

    if(index>=0 && index<items.length-1){
      focusTreeItem(items[index+1]);
    }

    return true;
  }

  if(e.key==="ArrowUp"){
    e.preventDefault();
    e.stopImmediatePropagation();

    if(index>0){
      focusTreeItem(items[index-1]);
    }

    return true;
  }

  if(e.key==="Enter" || e.key===" "){
    e.preventDefault();
    e.stopImmediatePropagation();

    active.click();

    return true;
  }

  return false;
}

function handleObsKeys(e){
  if(e.altKey || e.ctrlKey || e.shiftKey || e.metaKey)return false;

  if(e.key==="Enter"){
    const {active,index}=getObsState();

    if(index===-1)return false;

    e.preventDefault();
    e.stopImmediatePropagation();

    const checkboxContainer=active.closest("div[onclick]");

    if(!checkboxContainer){
      showNotice("Could not find clickable Obs-list container","error");
      return true;
    }

    checkboxContainer.click();
    return true;
  }

  if(e.key==="ArrowDown"){
    if(!moveObsFocus(1))return false;

    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  }

  if(e.key==="ArrowUp"){
    if(!moveObsFocus(-1))return false;

    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  }

  return false;
}

function waitForUsableEPJ(){
  return waitUntil(()=>{
    const frame=getEpjFrame();

    if(frame){
      const w=frame.contentWindow;
      const note=frame.contentDocument
        ?.querySelector(S.epjNote);

      if(
        note &&
        typeof w?.enableSave==="function" &&
        typeof w?.initEditor==="function"
      ){
        return {frame,w,note};
      }
    }

    return null;
  },"usable EPJpanel");
}

function waitForRichFrame(epj){
  return waitUntil(()=>{
    const rich=epj.contentDocument
      ?.querySelector(S.richFrame);

    const doc=rich?.contentDocument;
    const body=doc?.body;

    if(
      rich &&
      body &&
      (body.isContentEditable || doc.designMode==="on")
    ){
      return {rich,doc,body};
    }

    return null;
  },"editable richFrame");
}

function initEditorWhenReady(
  w,
  note,
  timeout=CONFIG.timings.timeout
){
  return new Promise((resolve,reject)=>{
    const start=Date.now();

    const attempt=()=>{
      try{
        w.enableSave();
        w.initEditor(note,CONFIG.values.editorForm);
        resolve();
      }catch(err){
        if(Date.now()-start>timeout){
          reject(err);
          return;
        }

        setTimeout(attempt,100);
      }
    };

    setTimeout(attempt,100);
  });
}

async function openTabControl(tabSelector,controlSelector){
  const control=await activateLeftControl(
    tabSelector,
    controlSelector
  );

  control.click();
}

async function openSvar(){
  await expandTreeAll(S.tabSvar);
  await focusFirstSvarItem();
}

async function openEpjTree(){
  await expandTreeAll(S.tabEpj);
  await focusFirstEpjForm();
}

async function createGreenForm(){
  await expandTreeAll(S.tabEpj);

  const oldSch=getEpjFrame()
    ?.contentDocument
    ?.querySelector(S.formType);

  await clickVisibleText(
    S.newFormLabel,
    L.newForm,
    leftDoc,
    "table"
  );

  const {control:sch}=await waitForEpjControl(
    S.formType,
    "fresh SCH dropdown",
    oldSch
  );

  const option=sch.options[1];

  if(!option || option.textContent.trim()!==L.greenForm){
    throw new Error(
      `Second SCH option is not "${L.greenForm}"`
    );
  }

  sch.selectedIndex=1;
  sch.dispatchEvent(new Event("input",{bubbles:true}));
  sch.dispatchEvent(new Event("change",{bubbles:true}));

  const {control:ok}=await waitForEpjControl(
    S.formOk,
    "visible OK button"
  );

  ok.click();
}

async function openEpjStatus(){
  const wasActive=document.querySelector(S.tabEpj)?.classList.contains("tabDown");
  await activateLeftTab(S.tabEpj,doc=>{
    const folder=doc.querySelector("td#row1.TreeParent");
    return folder?.textContent.trim()===L.statusFolder ? folder : null;
  },"EPJ Status folder");

  const isRendered=el=>{
    if(!el?.isConnected || ![...el.getClientRects()].some(
      rect=>rect.width>0&&rect.height>0
    ))return false;
    return el.ownerDocument.defaultView.getComputedStyle(el).visibility==="visible";
  };
  const folder=leftDoc().querySelector("td#row1.TreeParent");
  const getOverview=()=>{
    const cell=leftDoc()?.querySelector(S.statusOverview);
    return cell?.textContent.trim()===L.statusOverview&&isRendered(cell)
      ? cell : null;
  };

  if(!getOverview()){
    const expander=folder.closest("tr")?.querySelector("div.TreeOpen")||folder;
    expander.click();
  }

  const overview=await waitUntil(getOverview,"visible Status → Oversigt item");
  const oldStatus=getEpjFrame()?.contentDocument?.querySelector(S.status);
  let control=wasActive&&isRendered(oldStatus) ? oldStatus : null;

  if(!control){
    overview.click();
    control=await waitUntil(()=>{
      const current=getEpjFrame()?.contentDocument?.querySelector(S.status);
      return current!==oldStatus&&isRendered(current) ? current : null;
    },"fresh STATUS dropdown after Oversigt");
  }

  const value=control.value==="S" ? "P" : "S";
  if(![...control.options].some(option=>option.value===value)){
    throw new Error(`STATUS option ${value} is missing`);
  }

  control.value=value;
  const EventConstructor=control.ownerDocument.defaultView.Event;
  control.dispatchEvent(new EventConstructor("input",{bubbles:true}));
  control.dispatchEvent(new EventConstructor("change",{bubbles:true}));
}

async function openObsList(){
  const obsButton=await activateLeftControl(
    S.tabPatient,
    S.obsList,
    "Obs-list button"
  );

  const oldCheckbox=getObsState().checkboxes[0];

  obsButton.click();

  const checkbox=await waitUntil(()=>{
    const current=getObsState().checkboxes[0];

    return current&&current!==oldCheckbox
      ? current
      : null;
  },"fresh Obs-list checkbox");

  focusObsCheckbox(checkbox);
}

function getObsDepartmentSelector(){
  const frame=rightFrame();
  const select=frame?.contentDocument?.querySelector('form[name="listForm"] select[name="avdsel"]');
  return isVisible(frame)&&isVisible(select) ? select : null;
}

function nextObsDepartment(current,values){
  const hasExclude=values.includes("ExcludeAvd");
  const hasBlood=values.includes("B");
  if(hasExclude&&hasBlood)return current==="ExcludeAvd" ? "B" : "ExcludeAvd";
  const only=hasExclude ? "ExcludeAvd" : hasBlood ? "B" : null;
  return only&&current!==only ? only : "AllAvd";
}

async function toggleObsDepartment(){
  if(!getObsDepartmentSelector())await openObsList();
  const select=await waitUntil(getObsDepartmentSelector,"Obs-list department selector");
  const target=nextObsDepartment(select.value,[...select.options].map(option=>option.value));
  if(![...select.options].some(option=>option.value===target)){
    throw new Error(`Obs-list option ${target} is missing`);
  }
  if(select.value===target){
    focusObsCheckbox(getObsState().checkboxes.find(isVisible));
    return;
  }
  const oldDoc=select.ownerDocument;
  const oldFirst=getObsState().checkboxes[0];
  select.value=target;
  select.dispatchEvent(new oldDoc.defaultView.Event("change",{bubbles:true}));
  const result=await waitUntil(()=>{
    const state=getObsState();
    const current=getObsDepartmentSelector();
    if(!current||current.value!==target)return null;
    if(state.doc===oldDoc&&current===select&&state.checkboxes[0]===oldFirst)return null;
    if(state.doc.readyState==="loading")return null;
    return {checkbox:state.checkboxes.find(isVisible)};
  },"Obs-list refresh after department filter");
  if(result.checkbox)focusObsCheckbox(result.checkbox);
  else showNotice("Ingen prøver på OBS-listen med dette filter","success");
}

function moveObsFocus(direction){
  const {active,checkboxes,index}=getObsState();

  if(!active || !active.matches('input[type="checkbox"]')){
    return false;
  }

  if(index===-1)return false;

  const nextIndex=index+direction;

  if(nextIndex<0 || nextIndex>=checkboxes.length){
    return true;
  }

  focusObsCheckbox(checkboxes[nextIndex]);

  return true;
}

async function tagCurrentObsRow(){
  const {active,checkboxes,index}=getObsState();

  if(!active || !active.matches('input[type="checkbox"]')){
    throw new Error("No Obs-list checkbox is focused");
  }

  if(index===-1){
    throw new Error("Could not determine Obs-list row");
  }

  const row=active.closest("tr");

  if(!row){
    throw new Error("Could not find Obs-list row");
  }

  const fields=[...row.querySelectorAll('input[type="text"]')];
  const field=fields.at(-1);

  if(!field){
    throw new Error("Could not find text field in Obs-list row");
  }

  const oldFirstCheckbox=checkboxes[0];

  field.value=getInitials();
  field.dispatchEvent(new Event("input",{bubbles:true}));
  field.dispatchEvent(new Event("change",{bubbles:true}));

  const refreshedCheckboxes=await waitForObsRefresh(
    oldFirstCheckbox
  );

  const checkbox=refreshedCheckboxes[index];

  if(!checkbox){
    throw new Error("Obs-list row disappeared after refresh");
  }

  focusObsCheckbox(checkbox);
}

function isRichFrameContext(e){
  try{
    return e.currentTarget?.frameElement?.matches(S.richFrame)===true;
  }catch{
    return false;
  }
}

function isGreenFormContext(e){
  try{
    const win=e.currentTarget;
    const doc=win?.document;

    return (
      win?.frameElement?.id===CONFIG.frames.epjPanel &&
      !!(
        doc?.querySelector(S.greenApproval) ||
        doc?.querySelector(S.greenSign)
      )
    );
  }catch{
    return false;
  }
}

function fillInitialsField(field){
  const doc=field.ownerDocument;
  const win=doc.defaultView;
  const initials=getInitials();
  const valueSetter=Object.getOwnPropertyDescriptor(
    win.HTMLInputElement.prototype,
    "value"
  )?.set;

  field.focus();

  if(valueSetter){
    valueSetter.call(field,initials);
  }else{
    field.value=initials;
  }

  const EventConstructor=win.Event;
  field.dispatchEvent(new EventConstructor("input",{bubbles:true}));
  field.dispatchEvent(new EventConstructor("keyup",{bubbles:true}));
  field.dispatchEvent(new EventConstructor("change",{bubbles:true}));
  field.blur();
}

async function signActiveNote(e){
  const richFrame=e.currentTarget?.frameElement;
  const epjDoc=richFrame?.ownerDocument;
  const sign=epjDoc?.querySelector(S.noteSign);

  if(!sign){
    throw new Error("Could not find note signature field #sign");
  }

  fillInitialsField(sign);

  await new Promise(resolve=>setTimeout(
    resolve,
    CONFIG.timings.formInput
  ));

  const ok=await waitUntil(()=>{
    const control=epjDoc.querySelector(S.noteOkActive);
    return control&&!control.disabled ? control : null;
  },"enabled note button #OKACTIVE");

  ok.click();
}

async function completeGreenForm(e){
  const epjWin=e.currentTarget;
  const doc=epjWin.document;
  const firstApproval=doc.querySelector(S.greenApproval);
  const firstSign=doc.querySelector(S.greenSign);

  if(!firstApproval){
    throw new Error("Could not find green-form checkbox #K1OK");
  }

  const secondPart=firstApproval.checked&&!!firstSign?.value.trim();
  const approvalSelector=secondPart
    ? S.greenApproval2
    : S.greenApproval;
  const signSelector=secondPart
    ? S.greenSign2
    : S.greenSign;
  const part=secondPart ? "K2" : "K1";
  const approval=doc.querySelector(approvalSelector);

  if(!approval){
    throw new Error(`Could not find green-form checkbox #${part}OK`);
  }

  if(approval.disabled){
    throw new Error(`Green-form checkbox #${part}OK is disabled`);
  }

  if(!approval.checked){
    approval.click();
  }

  const sign=await waitUntil(()=>{
    const field=doc.querySelector(signSelector);
    return field&&!field.disabled&&!field.readOnly ? field : null;
  },`enabled green-form signature field #${part}SIGN`);

  fillInitialsField(sign);

  await new Promise(resolve=>setTimeout(
    resolve,
    CONFIG.timings.formInput
  ));

  const ok=await waitUntil(()=>{
    const control=doc.querySelector(S.formOk);
    return control&&!control.disabled ? control : null;
  },"enabled green-form button #OK");

  ok.click();
}

function runAltT(e){
  if(isRichFrameContext(e))return signActiveNote(e);
  if(isGreenFormContext(e))return completeGreenForm(e);
  return tagCurrentObsRow();
}

async function removeMarkedObs(){
  const {doc,checkboxes}=getObsState();
  const button=doc?.querySelector(S.removeMarked);

  if(!button){
    throw new Error(
      `Could not find "${L.removeMarked}" button`
    );
  }

  const oldFirstCheckbox=checkboxes[0];

  button.click();

  const refreshedCheckboxes=await waitForObsRefresh(
    oldFirstCheckbox
  );

  focusObsCheckbox(refreshedCheckboxes[0]);
}

async function focusPatientSearch(){
  const input=await activateLeftTab(
    S.tabPatient,
    doc=>{
      const control=doc.querySelector("input#ASKPNR");
      return isVisible(control)&&!control.disabled ? control : null;
    },
    "patient search input #ASKPNR"
  );
  input.ownerDocument.defaultView.focus();
  input.focus();
}

async function focusActivePatients(){
  const select=await activateLeftTab(
    S.tabPatient,
    doc=>{
      const control=doc.querySelector(S.activePatients);

      return (
        isVisible(control) &&
        control.options.length>0
      ) ? control : null;
    },
    "active patient list"
  );

  select.selectedIndex=0;

  const win=select.ownerDocument.defaultView;
  win.focus();
  select.focus();
}

async function openNewNote(){
  const button=await activateLeftControl(
    S.tabEpj,
    S.newNote,
    `"${L.newNote}" button`
  );

  button.click();

  const {frame:epj,w,note}=await waitForUsableEPJ();

  await new Promise(r=>setTimeout(r,300));
  await initEditorWhenReady(w,note);

  const {rich,doc,body}=await waitForRichFrame(epj);
  const win=rich.contentWindow;
  const html=doc.documentElement;

  installIn(win,true);

  epj.focus();
  epj.contentWindow.focus();

  rich.focus();
  win.focus();
  html.focus();

  const range=doc.createRange();
  range.selectNodeContents(body);
  range.collapse(false);

  const selection=win.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function findMibaFolder(){
  return [...(leftDoc()?.querySelectorAll(S.treeParent)||[])]
    .find(cell=>isVisible(cell)&&cell.textContent.trim()==="KMA SSI") || null;
}

function firstMibaFolderSample(folder){
  const row=folder?.closest("tr");
  for(let sibling=row?.nextElementSibling;sibling;sibling=sibling.nextElementSibling){
    for(const cell of sibling.querySelectorAll(`${S.treeParent},${S.treeItem}`)){
      if(cell.matches(S.treeParent))return null;
      if(isVisible(cell))return cell;
    }
  }
  return null;
}

async function focusFirstMibaSample(){
  const folder=await waitUntil(findMibaFolder,"KMA SSI folder");
  if(!firstMibaFolderSample(folder))folder.click();
  const sample=await waitUntil(
    ()=>firstMibaFolderSample(findMibaFolder()),
    "first visible sample in KMA SSI"
  );
  focusTreeItem(sample);
}

async function openMiba(){
  if(document.querySelector(S.tabSvar)?.classList.contains("tabDown")&&findMibaFolder()){
    await focusFirstMibaSample();
    return;
  }

  const win=await activateLeftTab(
    S.tabSvar,
    (doc,currentWin)=>(
      typeof currentWin?.wwSyncSvar==="function"
        ? currentWin
        : null
    ),
    "wwSyncSvar"
  );

  const beforeMibaDoc=leftDoc();

  win.wwSyncSvar();

  await waitForLeftDocumentReplacement(
    beforeMibaDoc
  );

  const treeLab=await waitUntil(()=>{
    const control=leftDoc()?.querySelector(S.treeLab);
    return isVisible(control) ? control : null;
  },"TreeLab button");

  const beforeTreeLabDoc=leftDoc();

  treeLab.click();

  await waitForLeftDocumentReplacement(
    beforeTreeLabDoc
  );

  await focusFirstMibaSample();
}

function closeShortcutHelp(){
  document.getElementById(HELP_ID)?.remove();
}

function closeCompactHelp(){
  document.getElementById(COMPACT_HELP_ID)?.remove();
}

function toggleCompactHelp(){
  if(document.getElementById(COMPACT_HELP_ID)){
    closeCompactHelp();
    return;
  }

  closeShortcutHelp();
  document.getElementById("lims-help-preview")?.remove();

  const panel=document.createElement("section");
  panel.id=COMPACT_HELP_ID;
  panel.setAttribute("role","region");
  panel.setAttribute("aria-label","LIMS hurtighjælp");
  Object.assign(panel.style,HELP_STYLES.panel,{
    position:"fixed",
    top:"2px",
    right:"16px",
    zIndex:"2147483647",
    width:"min(900px,calc(100vw - 32px))",
    height:"80px",
    boxSizing:"border-box",
    display:"grid",
    gridTemplateColumns:"repeat(4,minmax(0,1fr))",
    gridTemplateRows:"repeat(2,minmax(0,1fr))",
    gap:"4px 8px",
    padding:"7px 32px 7px 10px",
    overflow:"hidden"
  });

  const compactHints=[
    {shortcut:"Alt+C"},
    {shortcut:"Alt+1"},
    {shortcut:"Alt+2"},
    {shortcut:"Alt+T",title:"Tag prøve / signér"},
    {shortcut:"Alt+X"},
    {shortcut:"Alt+W"},
    {shortcut:"Shift+Alt+W",display:"Alt+Shift+W"},
    {shortcut:"Alt+M"}
  ];

  for(const hint of compactHints){
    const binding=bindings.find(item=>
      !item.helpOnly&&item.shortcut===hint.shortcut
    );
    if(!binding)throw new Error(`Missing shortcut ${hint.shortcut}`);

    const item=document.createElement("div");
    const keys=document.createElement("kbd");
    const label=document.createElement("span");
    const description=hint.title||binding.title;
    keys.textContent=hint.display||hint.shortcut;
    if(hint.shortcut==="Alt+T"){
      const emphasis=document.createElement("em");
      emphasis.textContent="Tag";
      label.append(emphasis,description.slice(3));
    }else{
      label.textContent=description;
    }
    item.title=`${keys.textContent} · ${description}`;
    Object.assign(item.style,{
      display:"flex",
      alignItems:"center",
      gap:"8px",
      minWidth:"0",
      minHeight:"0",
      padding:"3px 7px",
      borderRadius:"5px",
      background:"#f3f5f8"
    });
    Object.assign(keys.style,HELP_STYLES.keys);
    Object.assign(label.style,{
      overflow:"hidden",
      textOverflow:"ellipsis",
      whiteSpace:"nowrap"
    });
    item.append(keys,label);
    panel.appendChild(item);
  }

  const close=document.createElement("button");
  close.type="button";
  close.textContent="×";
  close.title="Luk hurtighjælp";
  close.setAttribute("aria-label","Luk hurtighjælp");
  Object.assign(close.style,HELP_STYLES.icon,{
    position:"absolute",
    top:"7px",
    right:"5px"
  });
  close.addEventListener("click",closeCompactHelp);

  const expand=document.createElement("button");
  expand.type="button";
  expand.textContent="↗";
  expand.title="Vis alle genveje (AltGr+H)";
  expand.setAttribute("aria-label","Udvid til alle genveje");
  expand.setAttribute("aria-controls",HELP_ID);
  Object.assign(expand.style,HELP_STYLES.icon,{
    position:"absolute",
    bottom:"7px",
    right:"5px"
  });
  expand.addEventListener("click",toggleShortcutHelp);
  panel.append(close,expand);
  (document.body||document.documentElement).appendChild(panel);
}

function toggleShortcutHelp(){
  const existing=document.getElementById(HELP_ID);

  if(existing){
    existing.remove();
    return;
  }

  closeCompactHelp();

  const panel=document.createElement("section");
  panel.id=HELP_ID;
  panel.tabIndex=-1;
  panel.setAttribute("role","dialog");
  panel.setAttribute("aria-labelledby",`${HELP_ID}-title`);
  Object.assign(panel.style,HELP_STYLES.panel,{
    position:"fixed",
    top:"16px",
    right:"16px",
    zIndex:"2147483647",
    width:"min(390px, calc(100vw - 32px))",
    maxHeight:"calc(100vh - 32px)",
    boxSizing:"border-box",
    overflow:"auto",
    padding:"14px"
  });

  const header=document.createElement("div");
  Object.assign(header.style,{
    display:"flex",
    alignItems:"center",
    gap:"8px",
    marginBottom:"6px"
  });

  const title=document.createElement("strong");
  title.id=`${HELP_ID}-title`;
  title.textContent="LIMS-genveje";
  title.style.fontSize="15px";

  const version=document.createElement("span");
  version.textContent=`Version ${CONFIG.version}`;
  version.style.color="#617184";

  const initials=document.createElement("span");
  initials.textContent=`Initialer ${getInitials()}`;
  Object.assign(initials.style,{
    display:"inline-block",
    marginBottom:"10px",
    padding:"3px 7px",
    borderRadius:"4px",
    background:"#f3f5f8",
    color:"#617184"
  });

  const close=document.createElement("button");
  close.type="button";
  close.textContent="×";
  close.title="Luk";
  close.setAttribute("aria-label","Luk genvejslisten");
  Object.assign(close.style,HELP_STYLES.icon,{
    marginLeft:"auto"
  });
  close.addEventListener("click",closeShortcutHelp);

  header.append(title,version,close);
  panel.appendChild(header);
  panel.appendChild(initials);

  const table=document.createElement("table");
  Object.assign(table.style,{
    width:"100%",
    borderCollapse:"collapse",
    font:"inherit"
  });

  for(const binding of bindings){
    if(binding.showInHelp===false)continue;

    const {
      shortcut,
      helpShortcut=shortcut,
      title:description,
      subordinate=false
    }=binding;
    const row=document.createElement("tr");
    const keys=document.createElement("td");
    const badge=document.createElement("kbd");
    const action=document.createElement("td");

    badge.textContent=helpShortcut;
    Object.assign(badge.style,HELP_STYLES.keys);
    keys.appendChild(badge);

    const inlineItalicText=binding.inlineItalicText;
    const inlineItalicIndex=inlineItalicText
      ? description.indexOf(inlineItalicText)
      : -1;

    if(inlineItalicIndex>=0){
      const emphasis=document.createElement("em");
      emphasis.textContent=inlineItalicText;
      action.append(
        description.slice(0,inlineItalicIndex),
        emphasis,
        description.slice(inlineItalicIndex+inlineItalicText.length)
      );
    }else if(
      binding.italicPrefix &&
      description.startsWith(binding.italicPrefix)
    ){
      const emphasis=document.createElement("em");
      emphasis.textContent=binding.italicPrefix;
      action.append(
        emphasis,
        description.slice(binding.italicPrefix.length)
      );
    }else{
      action.textContent=description;
    }

    Object.assign(keys.style,{
      padding:subordinate
        ? "4px 10px 4px 10px"
        : "7px 10px 4px 0",
      whiteSpace:"nowrap",
      verticalAlign:"middle",
      borderLeft:subordinate
        ? "2px solid #ccd5df"
        : "2px solid transparent"
    });
    Object.assign(action.style,{
      padding:subordinate
        ? "4px 6px 4px 0"
        : "7px 0 4px",
      verticalAlign:"middle",
      lineHeight:"1.4"
    });

    if(subordinate){
      row.style.background="#f3f5f8";
    }

    row.append(keys,action);
    table.appendChild(row);
  }

  panel.appendChild(table);
  addAliasImport(panel);

  const footer=document.createElement("div");
  footer.textContent="AltGr+H eller Esc lukker";
  Object.assign(footer.style,{
    marginTop:"10px",
    paddingTop:"8px",
    borderTop:"1px solid #e1e7ee",
    color:"#617184",
    fontSize:"12px"
  });
  panel.appendChild(footer);

  (document.body||document.documentElement).appendChild(panel);
  panel.focus({preventScroll:true});
}

const bindings=[
  {
    key:"c",
    shift:false,
    shortcut:"Alt+C",
    title:"Kopiér CPR-nummer",
    run:copyContextText
  },
  {
    key:"1",
    shift:false,
    shortcut:"Alt+1",
    title:"Problemliste",
    run:openProblemList
  },
  {
    key:"2",
    shift:false,
    shortcut:"Alt+2",
    title:"Obsliste",
    run:openObsList
  },
  {
    key:"2",
    shift:true,
    code:"Digit2",
    shortcut:"Shift+Alt+2",
    title:"Skift Labafdeling Blod/Andet",
    subordinate:true,
    run:toggleObsDepartment
  },
  {
    key:"t",
    shift:false,
    shortcut:"Alt+T",
    title:"Tag prøve på OBS liste med dine initialer",
    italicPrefix:"Tag",
    subordinate:true,
    getErrorTitle:e=>{
      if(isRichFrameContext(e))return "Signér nyt notat";
      if(isGreenFormContext(e))return "Godkend grønt skema";
      return "Tag prøve på OBS liste med dine initialer";
    },
    run:runAltT
  },
  {
    key:"t",
    shift:true,
    shortcut:"Shift+Alt+T",
    title:"Skift gemte initialer",
    subordinate:true,
    run:changeInitials
  },
  {
    key:"x",
    shift:false,
    shortcut:"Alt+X",
    title:"Fjern markerede",
    subordinate:true,
    run:removeMarkedObs
  },
  {
    key:"p",
    shift:false,
    shortcut:"Alt+P",
    title:"Find patient fane",
    run:focusPatientSearch
  },
  {
    key:"a",
    shift:false,
    shortcut:"Alt+A",
    title:"Egen patientliste (dagens patienter)",
    subordinate:true,
    run:focusActivePatients
  },
  {
    key:"j",
    shift:false,
    shortcut:"Alt+J",
    helpShortcut:"Alt+J / Alt+N",
    title:"EPN fane",
    run:openEpjTree
  },
  {
    key:"n",
    shift:false,
    shortcut:"Alt+N",
    title:"EPN fane",
    showInHelp:false,
    run:openEpjTree
  },
  {
    key:"w",
    shift:false,
    shortcut:"Alt+W",
    title:L.newNote,
    subordinate:true,
    run:openNewNote
  },
  {
    key:"w",
    shift:true,
    shortcut:"Shift+Alt+W",
    title:"Nyt grønt skema",
    subordinate:true,
    run:createGreenForm
  },
  {
    helpOnly:true,
    shortcut:"Alt+T",
    title:"Signer (Tag) notat/skema",
    inlineItalicText:"Tag",
    subordinate:true
  },
  {
    key:"q",
    shift:false,
    shortcut:"Alt+Q",
    title:"Skift patientliste (Problem/Afsluttet)",
    subordinate:true,
    run:openEpjStatus
  },
  {
    key:"s",
    shift:false,
    shortcut:"Alt+S",
    title:"Vis labsvar fane",
    run:openSvar
  },
  {
    key:"m",
    shift:false,
    shortcut:"Alt+M",
    title:"MiBa",
    subordinate:true,
    run:openMiba
  },
  {
    key:"h",
    code:"KeyH",
    shift:false,
    shortcut:"Alt+H",
    title:"Vis hurtighjælp",
    run:toggleCompactHelp
  },
  {
    key:"h",
    code:"KeyH",
    shift:false,
    altGraph:true,
    shortcut:"AltGr+H",
    title:"Vis genveje",
    run:toggleShortcutHelp
  }
];

function findBinding(e){
  const altGraph=e.getModifierState?.("AltGraph")===true;
  if(e.metaKey || (!e.altKey&&!altGraph))return null;

  const key=e.key.toLowerCase();

  return bindings.find(binding=>(
    !binding.helpOnly &&
    (binding.altGraph
      ? altGraph
      : e.altKey&&!e.ctrlKey&&!altGraph) &&
    (binding.code ? binding.code===e.code : binding.key===key) &&
    binding.shift===e.shiftKey
  )) || null;
}

async function limsShortcut(e){
  const binding=findBinding(e);
  if(!binding)return;

  e.preventDefault();
  e.stopImmediatePropagation();

  const errorTitle=binding.getErrorTitle?.(e) || binding.title;

  try{
    await binding.run(e);
  }catch(err){
    const detail=err?.message || String(err);
    const message=`${binding.shortcut} ${errorTitle}: ${detail}`;

    console.error("LIMS shortcut failed:",err);
    showNotice(message,"error");
  }
}

function blockBrokenCtrlArrow(e){
  if(
    e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    (e.key==="ArrowLeft" || e.key==="ArrowRight")
  ){
    e.stopImmediatePropagation();
  }
}

function handleHelpKeys(e){
  if(
    e.key!=="Escape" ||
    e.altKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.metaKey ||
    (!document.getElementById(HELP_ID)&&
      !document.getElementById(COMPACT_HELP_ID))
  ){
    return;
  }

  e.preventDefault();
  e.stopImmediatePropagation();
  closeShortcutHelp();
  closeCompactHelp();
}

function installIn(win,force=false){
  const existing=win[INSTALL_KEY];

  if(
    !force &&
    existing?.version===CONFIG.version &&
    existing.document===win.document
  )return;

  if(typeof existing?.uninstall==="function"){
    existing.uninstall();
  }else if(win.__limsKeyboardLayerInstalled===true){
    throw new Error(
      "An older keyboard layer is active. Reload the page once, then install this version."
    );
  }

  const listeners=[
    ["keydown",handleHelpKeys,true],
    ["keydown",blockBrokenCtrlArrow,true],
    ["keydown",handleProblemKeys,true],
    ["keydown",handleTreeKeys,true],
    ["keydown",handleObsKeys,true],
    ["keydown",limsShortcut,true]
  ];

  for(const args of listeners){
    win.addEventListener(...args);
  }

  const frameListeners=new Map();

  const installFrame=frame=>{
    if(frameListeners.has(frame))return;

    const onLoad=()=>{
      try{
        installIn(frame.contentWindow,true);
      }catch(err){
        console.warn("Could not install LIMS shortcuts in frame:",err);
      }
    };

    frame.addEventListener("load",onLoad);
    frameListeners.set(frame,onLoad);
    onLoad();
  };

  const installFramesIn=node=>{
    if(node?.matches?.("iframe")){
      installFrame(node);
    }

    for(const frame of node?.querySelectorAll?.("iframe")||[]){
      installFrame(frame);
    }
  };

  const observer=new win.MutationObserver(mutations=>{
    for(const mutation of mutations){
      for(const node of mutation.addedNodes){
        installFramesIn(node);
      }
    }
  });

  const uninstall=()=>{
    observer.disconnect();
    aliasObserver.stop();
    contextCopyObserver.stop();

    if(win===window){
      closeShortcutHelp();
      closeCompactHelp();
    }

    for(const args of listeners){
      win.removeEventListener(...args);
    }

    for(const [frame,onLoad] of frameListeners){
      frame.removeEventListener("load",onLoad);

      try{
        frame.contentWindow?.[INSTALL_KEY]?.uninstall?.();
      }catch{}
    }

    frameListeners.clear();

    if(win[INSTALL_KEY]?.uninstall===uninstall){
      delete win[INSTALL_KEY];
    }

    if(win.__limsKeyboardLayerInstalled===CONFIG.version){
      delete win.__limsKeyboardLayerInstalled;
    }
  };

  const aliasObserver=observeAliases(win);
  const contextCopyObserver=observeContextCopyButton(win);
  win[INSTALL_KEY]={
    refreshAliases:aliasObserver.refresh,
    refreshContextCopy:contextCopyObserver.refresh,
    copyContextText,
    showNotice,
    version:CONFIG.version,
    document:win.document,
    shortcuts:bindings
      .filter(binding=>!binding.helpOnly)
      .map(({shortcut,title})=>({shortcut,title})),
    uninstall
  };
  win.__limsKeyboardLayerInstalled=CONFIG.version;

  installFramesIn(win.document);
  observer.observe(win.document.documentElement,{
    childList:true,
    subtree:true
  });

  if(win===window){
    showNotice(
      `LIMS-genveje installeret · v${CONFIG.version} · Initialer ${getInitials()} · Alt+H viser hurtighjælp · AltGr+H viser alle genveje`,
      "success"
    );
  }
}

try{
  installIn(window);
}catch(err){
  console.error("LIMS keyboard layer installation failed:",err);
  showNotice(err?.message||String(err),"error");
}

})();
