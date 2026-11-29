import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { Canvas, FabricImage, FabricObject, IText, Rect, Circle, Line } from "fabric";
import { ArrowLeft, Circle as CircleIcon, Copy, ImagePlus, Redo2, Save, Square, Trash2, Type, Undo2 } from "lucide-react";
import { createAdminTemplate, getAdminTemplate, saveTemplatePreview, updateAdminTemplate } from "../../services/templateGallery.service";
import { getProducts, getProductDetails } from "../../services/product.service";

FabricObject.customProperties = [...new Set([...(FabricObject.customProperties || []), "id", "name", "placeholderKey"])];
const input = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent";
const pxPerMm = 96 / 25.4;
const fresh = () => ({ name: "", description: "", productId: "", widthMm: 100, heightMm: 100, bleedMm: 3, safeMarginMm: 3, printDpi: 300, supportsVariableData: false, isFeatured: false, isActive: true, placeholders: [] });

export default function AdminTemplateEditorPage() {
  const { templateId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const canvasElement = useRef(null);
  const canvasRef = useRef(null);
  const pendingJSON = useRef(null);
  const history = useRef([]);
  const historyPos = useRef(-1);
  const restoring = useRef(false);
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [form, setForm] = useState(fresh);
  const [selection, setSelection] = useState(null);
  const [layers, setLayers] = useState([]);
  const [canvasReady, setCanvasReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);

  const canvasWidth = useMemo(() => Math.max(80, Math.round((Number(form.widthMm) + Number(form.bleedMm) * 2) * pxPerMm)), [form.widthMm, form.bleedMm]);
  const canvasHeight = useMemo(() => Math.max(80, Math.round((Number(form.heightMm) + Number(form.bleedMm) * 2) * pxPerMm)), [form.heightMm, form.bleedMm]);

  const sync = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const obj = canvas.getActiveObject();
    setSelection(obj ? { id: obj.id, name: obj.name || "Object", type: obj.type, text: obj.text || "", fontSize: obj.fontSize || 28, fontFamily: obj.fontFamily || "Arial", fill: typeof obj.fill === "string" ? obj.fill : "#183B35", angle: obj.angle || 0 } : null);
    setLayers(canvas.getObjects().map(o => ({ id: o.id, name: o.name || o.type, type: o.type })).reverse());
  }, []);
  const saveHistory = useCallback(() => {
    const c = canvasRef.current;
    if (!c || restoring.current) return;
    const snapshot = JSON.stringify(c.toObject(["id", "name", "placeholderKey"]));
    if (history.current[historyPos.current] === snapshot) { sync(); return; }
    history.current = [...history.current.slice(0, historyPos.current + 1), snapshot].slice(-30);
    historyPos.current = history.current.length - 1;
    setDirty(true); sync();
  }, [sync]);

  useEffect(() => { getProducts({ page: 1, limit: 100 }).then(r => setProducts(r.products || [])).catch(() => setError("Unable to load products.")); }, []);
  useEffect(() => {
    let live = true;
    const sourceId = templateId || params.get("duplicate");
    if (!sourceId) { setLoading(false); return () => { live = false; }; }
    getAdminTemplate(sourceId).then(async t => {
      if (!live) return;
      const p = await getProductDetails(t.products?.slug || t.product_id);
      if (!live) return;
      setProduct(p);
      setForm({ ...fresh(), name: templateId ? t.name : `${t.name} copy`, description: t.description || "", productId: t.product_id, widthMm: Number(t.width_mm), heightMm: Number(t.height_mm), bleedMm: Number(t.bleed_mm), safeMarginMm: Number(t.safe_margin_mm), printDpi: Number(t.print_dpi), supportsVariableData: Boolean(t.supports_variable_data), isFeatured: templateId ? Boolean(t.is_featured) : false, isActive: templateId ? Boolean(t.is_active) : true, placeholders: (t.template_placeholders || []).map(x => ({ fieldKey:x.field_key, fieldLabel:x.field_label, fieldType:x.field_type, canvasObjectId:x.canvas_object_id, defaultValue:x.default_value || "", maximumLength:x.maximum_length, isRequired:x.is_required, autoFit:x.auto_fit })) });
      pendingJSON.current = t.editor_json;
      const targetWidth = Math.round((Number(t.width_mm) + Number(t.bleed_mm) * 2) * pxPerMm);
      const targetHeight = Math.round((Number(t.height_mm) + Number(t.bleed_mm) * 2) * pxPerMm);
      if (canvasRef.current?.width === targetWidth && canvasRef.current?.height === targetHeight) {
        const canvas = canvasRef.current;
        restoring.current = true;
        await canvas.loadFromJSON(t.editor_json);
        canvas.getObjects().forEach(o => { if (!o.id) o.id = crypto.randomUUID(); });
        canvas.requestRenderAll(); restoring.current = false;
        history.current = [JSON.stringify(canvas.toObject(["id","name","placeholderKey"]))]; historyPos.current = 0; sync();
        pendingJSON.current = null;
      }
    }).catch(e => setError(e.response?.data?.message || "Unable to load template.")).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [templateId, params]);
  useEffect(() => {
    if (!form.productId) { setProduct(null); return; }
    const chosen = products.find(p => p.id === form.productId);
    if (chosen) getProductDetails(chosen.slug).then(p => setProduct(p)).catch(() => setProduct(null));
  }, [form.productId, products]);

  useEffect(() => {
    if (!canvasElement.current) return;
    const canvas = new Canvas(canvasElement.current, { width: canvasWidth, height: canvasHeight, backgroundColor: "#FFFFFF", preserveObjectStacking: true, selection: true });
    canvasRef.current = canvas;
    canvas.on("object:added", saveHistory); canvas.on("object:removed", saveHistory); canvas.on("object:modified", saveHistory); canvas.on("text:changed", saveHistory);
    canvas.on("selection:created", sync); canvas.on("selection:updated", sync); canvas.on("selection:cleared", sync);
    const initial = pendingJSON.current;
    pendingJSON.current = null;
    if (initial) {
      restoring.current = true;
      canvas.loadFromJSON(initial).then(() => { canvas.getObjects().forEach(o => { if (!o.id) o.id = crypto.randomUUID(); }); canvas.requestRenderAll(); restoring.current = false; history.current = [JSON.stringify(canvas.toObject(["id", "name", "placeholderKey"]))]; historyPos.current = 0; sync(); });
    } else { history.current = [JSON.stringify(canvas.toObject(["id", "name", "placeholderKey"]))]; historyPos.current = 0; }
    setCanvasReady(true);
    return () => { if (canvas.getObjects().length && !restoring.current) pendingJSON.current = canvas.toObject(["id","name","placeholderKey"]); canvas.off(); canvas.dispose(); canvasRef.current = null; setCanvasReady(false); };
  }, [canvasWidth, canvasHeight, saveHistory, sync]);

  useEffect(() => {
    const warn = e => { if (dirty && !saving) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  function edit(key, value) { setForm(prev => ({ ...prev, [key]: value })); setDirty(true); }
  function addObject(obj, name) {
    const c = canvasRef.current; if (!c) return;
    obj.set({ id: crypto.randomUUID(), name, originX:"center", originY:"center", left:canvasWidth/2, top:canvasHeight/2, cornerColor:"#168477", borderColor:"#168477", transparentCorners:false });
    c.add(obj); c.setActiveObject(obj); c.requestRenderAll();
  }
  function addText() { addObject(new IText("Your text", { fontFamily:"Arial", fontSize:Math.max(18, canvasWidth/10), fill:"#183B35" }), "Text"); }
  function addShape(shape) {
    const size = Math.min(canvasWidth, canvasHeight) / 3;
    if (shape === "rectangle") addObject(new Rect({ width:size, height:size*.7, fill:"#168477", rx:3, ry:3 }), "Rectangle");
    if (shape === "circle") addObject(new Circle({ radius:size/2, fill:"#168477" }), "Circle");
    if (shape === "line") addObject(new Line([0,0,size,0], { stroke:"#183B35", strokeWidth:3 }), "Line");
  }
  async function addImage(file) {
    if (!file || !["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 2*1024*1024) { setError("Choose a PNG, JPG or WebP image up to 2 MB."); return; }
    try { const bitmap=await createImageBitmap(file); const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height)); const el=document.createElement("canvas");el.width=Math.max(1,Math.round(bitmap.width*scale));el.height=Math.max(1,Math.round(bitmap.height*scale));el.getContext("2d").drawImage(bitmap,0,0,el.width,el.height);bitmap.close();const image=await FabricImage.fromURL(el.toDataURL("image/webp",.78)); image.scale(Math.min(canvasWidth*.6/image.width,canvasHeight*.6/image.height,1)); addObject(image,file.name); }
    catch { setError("Unable to load this image."); }
  }
  function updateSelection(properties) { const c=canvasRef.current, obj=c?.getActiveObject(); if(!obj)return; obj.set(properties); obj.setCoords(); c.requestRenderAll(); saveHistory(); sync(); }
  function removeSelection() { const c=canvasRef.current; if(!c)return; c.remove(...c.getActiveObjects()); c.discardActiveObject(); c.requestRenderAll(); saveHistory(); }
  async function duplicateSelection() { const c=canvasRef.current, obj=c?.getActiveObject(); if(!obj)return; const copy=await obj.clone(["id","name","placeholderKey"]); copy.set({id:crypto.randomUUID(),name:`${obj.name||"Object"} copy`,left:obj.left+20,top:obj.top+20}); c.add(copy);c.setActiveObject(copy);c.requestRenderAll();saveHistory(); }
  async function restore(index) { const c=canvasRef.current; if(!c||index<0||index>=history.current.length)return; restoring.current=true; await c.loadFromJSON(history.current[index]); historyPos.current=index; c.requestRenderAll(); restoring.current=false; sync(); }
  function undo() { restore(historyPos.current-1); }
  function redo() { restore(historyPos.current+1); }
  function setPlaceholder(index, key, value) { const fields=[...form.placeholders]; fields[index]={...fields[index],[key]:value}; edit("placeholders",fields); }
  function addPlaceholder() { if(!selection) {setError("Select a text or number object first.");return;} if(!form.supportsVariableData) {setError("Enable variable data for a product that supports it first.");return;} edit("placeholders",[...form.placeholders,{fieldKey:`field_${form.placeholders.length+1}`,fieldLabel:"New field",fieldType:"text",canvasObjectId:selection.id,defaultValue:"",maximumLength:40,isRequired:false,autoFit:true}]); }
  function removePlaceholder(index) { edit("placeholders",form.placeholders.filter((_,i)=>i!==index)); }
  function validate() {
    if (!form.name.trim() || !form.productId) return "Add a template name and select a product.";
    const d=product?.dimensions;
    if (d && (form.widthMm<Number(d.min_width_mm)||form.widthMm>Number(d.max_width_mm)||form.heightMm<Number(d.min_height_mm)||form.heightMm>Number(d.max_height_mm))) return "Template dimensions must be within this product's size limits.";
    if (d?.allow_custom_dimensions===false && (Number(form.widthMm)!==Number(d.default_width_mm)||Number(form.heightMm)!==Number(d.default_height_mm))) return "This product only permits its default dimensions.";
    if (form.supportsVariableData && !product?.supports_variable_data) return "Selected product does not support variable data.";
    const objects=canvasRef.current?.getObjects()||[];
    const ids=new Set(objects.map(o=>o.id));
    if (form.placeholders.some(p=>!ids.has(p.canvasObjectId))) return "A variable-data field references a removed canvas object.";
    if (new Set(form.placeholders.map(p=>p.fieldKey.toLowerCase())).size!==form.placeholders.length) return "Placeholder field keys must be unique.";
    return "";
  }
  async function save() {
    setError("");setNotice("");const issue=validate();if(issue){setError(issue);return;}
    const c=canvasRef.current;if(!c)return;
    setSaving(true);
    try {
      const payload={...form,widthMm:Number(form.widthMm),heightMm:Number(form.heightMm),bleedMm:Number(form.bleedMm),safeMarginMm:Number(form.safeMarginMm),printDpi:Number(form.printDpi),editorJson:c.toObject(["id","name","placeholderKey"])};
      const result=templateId?await updateAdminTemplate(templateId,payload):await createAdminTemplate(payload);
      const savedId=result.id;
      await saveTemplatePreview(savedId,c.toDataURL({format:"png",multiplier:Math.min(2,1200/Math.max(c.width,c.height))}));
      setDirty(false);setNotice("Template saved successfully.");
      if(!templateId)navigate(`/admin/templates/${savedId}/edit`,{replace:true});
    } catch(e) { setError(e.response?.data?.message||"Unable to save template."); }
    finally { setSaving(false); }
  }

  const dimensions=product?.dimensions;
  if(loading)return <div className="rounded-xl border border-line bg-white p-10 text-center text-muted">Loading template…</div>;
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><Link to="/admin/templates" aria-label="Back to templates" className="rounded-lg border border-line bg-white p-2"><ArrowLeft size={18}/></Link><div><h2 className="text-xl font-semibold text-primary">{templateId?"Edit template":"Create template"}</h2><p className="text-sm text-muted">Build an artwork layout and configure data fields.</p></div></div><button disabled={saving} onClick={save} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>{saving?"Saving…":"Save template"}</button></div>
    {error&&<div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}{notice&&<div role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
    <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)_300px]">
      <section className="h-fit space-y-3 rounded-xl border border-line bg-white p-4"><h3 className="font-semibold text-primary">Template details</h3>
        <label className="block text-xs font-medium text-muted">Name<input className={`${input} mt-1`} value={form.name} maxLength={150} onChange={e=>edit("name",e.target.value)} /></label>
        <label className="block text-xs font-medium text-muted">Description<textarea className={`${input} mt-1`} rows={3} value={form.description} onChange={e=>edit("description",e.target.value)} /></label>
        <label className="block text-xs font-medium text-muted">Product<select className={`${input} mt-1`} value={form.productId} onChange={e=>{edit("productId",e.target.value);setProduct(null);}}><option value="">Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-2">{[["Width (mm)","widthMm"],["Height (mm)","heightMm"],["Bleed (mm)","bleedMm"],["Safe margin (mm)","safeMarginMm"],["Print DPI","printDpi"]].map(([label,key])=><label key={key} className="text-xs font-medium text-muted">{label}<input type="number" min={key==="printDpi"?72:0.1} max={key==="printDpi"?1200:10000} step={key==="printDpi"?1:0.1} className={`${input} mt-1`} value={form[key]} onChange={e=>edit(key,Number(e.target.value))}/></label>)}</div>
        {dimensions&&<p className="rounded-lg bg-cream px-3 py-2 text-xs text-muted">Allowed: {dimensions.min_width_mm}–{dimensions.max_width_mm} × {dimensions.min_height_mm}–{dimensions.max_height_mm} mm</p>}
        {product?.supports_variable_data&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.supportsVariableData} onChange={e=>edit("supportsVariableData",e.target.checked)}/>Enable variable data</label>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isFeatured} onChange={e=>edit("isFeatured",e.target.checked)}/>Featured</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={e=>edit("isActive",e.target.checked)}/>Active and available to customers</label>
      </section>
      <section className="min-w-0 rounded-xl border border-line bg-white p-4"><div className="mb-4 flex flex-wrap items-center gap-2"><button className="tool" onClick={addText}><Type size={16}/>Text</button><button className="tool" onClick={()=>addShape("rectangle")}><Square size={16}/>Rectangle</button><button className="tool" onClick={()=>addShape("circle")}><CircleIcon size={16}/>Circle</button><button className="tool" onClick={()=>addShape("line")}>Line</button><label className="tool cursor-pointer"><ImagePlus size={16}/>Image<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e=>{addImage(e.target.files?.[0]);e.target.value="";}}/></label><label className="tool">Background<input aria-label="Canvas background" type="color" defaultValue="#ffffff" className="h-5 w-6" onChange={e=>{const c=canvasRef.current;if(c){c.backgroundColor=e.target.value;c.requestRenderAll();saveHistory();}}}/></label><button title="Undo" className="tool" disabled={historyPos.current<=0} onClick={undo}><Undo2 size={16}/></button><button title="Redo" className="tool" disabled={historyPos.current>=history.current.length-1} onClick={redo}><Redo2 size={16}/></button></div>
        <div className="overflow-auto rounded-lg border border-dashed border-line bg-cream p-4"><div className="mx-auto w-fit max-w-full shadow-sm"><div className="relative"><canvas ref={canvasElement} className="max-w-full" style={{maxWidth:"100%",height:"auto"}}/><div aria-hidden="true" className="pointer-events-none absolute border border-dashed border-emerald-700/70" style={{left:`${Number(form.bleedMm)/(Number(form.widthMm)+Number(form.bleedMm)*2)*100}%`,top:`${Number(form.bleedMm)/(Number(form.heightMm)+Number(form.bleedMm)*2)*100}%`,width:`${Number(form.widthMm)/(Number(form.widthMm)+Number(form.bleedMm)*2)*100}%`,height:`${Number(form.heightMm)/(Number(form.heightMm)+Number(form.bleedMm)*2)*100}%`}}><div className="absolute border border-dotted border-red-500/70" style={{inset:`${Number(form.safeMarginMm)/Number(form.widthMm)*100}% ${Number(form.safeMarginMm)/Number(form.heightMm)*100}%`}}/></div></div></div></div><p className="mt-2 text-xs text-muted">Bleed edge · dashed green trim line · dotted red safe margin · {form.widthMm} × {form.heightMm} mm</p>
      </section>
      <aside className="h-fit space-y-4 rounded-xl border border-line bg-white p-4"><h3 className="font-semibold text-primary">Object properties</h3>{selection?<><p className="truncate text-xs text-muted">{selection.name} · {selection.type}</p>{selection.type.includes("text")&&<label className="block text-xs text-muted">Text content<input className={`${input} mt-1`} value={selection.text} onChange={e=>updateSelection({text:e.target.value})}/></label>}<label className="block text-xs text-muted">Font family<input className={`${input} mt-1`} value={selection.fontFamily} onChange={e=>updateSelection({fontFamily:e.target.value})}/></label><label className="block text-xs text-muted">Font size / stroke width<input type="number" className={`${input} mt-1`} value={selection.fontSize} onChange={e=>updateSelection({fontSize:Number(e.target.value)})}/></label><label className="block text-xs text-muted">Object colour<input type="color" className={`${input} mt-1 h-10 p-1`} value={/^#[0-9a-f]{6}$/i.test(selection.fill)?selection.fill:"#183B35"} onChange={e=>updateSelection({fill:e.target.value})}/></label><label className="block text-xs text-muted">Rotation<input type="number" className={`${input} mt-1`} value={selection.angle} onChange={e=>updateSelection({angle:Number(e.target.value)})}/></label><div className="flex gap-2"><button className="tool" onClick={duplicateSelection}><Copy size={15}/>Duplicate</button><button className="tool" onClick={removeSelection}><Trash2 size={15}/>Delete</button></div></>:<p className="text-sm text-muted">Select an object on the canvas to edit it.</p>}
        <div className="border-t border-line pt-3"><h4 className="mb-2 text-sm font-semibold">Layers</h4><div className="max-h-36 space-y-1 overflow-auto">{layers.map(l=><button key={l.id} className={`block w-full truncate rounded px-2 py-1.5 text-left text-xs ${selection?.id===l.id?"bg-primary text-white":"hover:bg-cream"}`} onClick={()=>{const o=canvasRef.current?.getObjects().find(x=>x.id===l.id);if(o){canvasRef.current.setActiveObject(o);sync();}}}>{l.name}</button>)}</div></div>
      </aside>
    </div>
    <section className="rounded-xl border border-line bg-white p-4"><div className="mb-3 flex items-center justify-between"><div><h3 className="font-semibold text-primary">Variable-data fields</h3><p className="text-xs text-muted">Map text objects to CSV columns.</p></div><button onClick={addPlaceholder} className="rounded-lg border border-line px-3 py-2 text-sm">Add field</button></div>
      {form.placeholders.length===0?<p className="rounded-lg bg-cream p-3 text-sm text-muted">No placeholders configured.</p>:<div className="space-y-3">{form.placeholders.map((p,i)=><div key={`${i}-${p.fieldKey}`} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-2 xl:grid-cols-4"><input className={input} aria-label="Field key" value={p.fieldKey} onChange={e=>setPlaceholder(i,"fieldKey",e.target.value)} placeholder="field_key"/><input className={input} aria-label="Field label" value={p.fieldLabel} onChange={e=>setPlaceholder(i,"fieldLabel",e.target.value)} placeholder="Field label"/><select className={input} aria-label="Field type" value={p.fieldType} onChange={e=>setPlaceholder(i,"fieldType",e.target.value)}><option value="text">Text</option><option value="number">Number</option></select><select className={input} aria-label="Canvas object" value={p.canvasObjectId} onChange={e=>setPlaceholder(i,"canvasObjectId",e.target.value)}>{layers.filter(l=>l.type.includes("text")).map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select><input className={input} aria-label="Default value" value={p.defaultValue||""} onChange={e=>setPlaceholder(i,"defaultValue",e.target.value)} placeholder="Default value"/><input className={input} aria-label="Maximum length" type="number" min="1" max="1000" value={p.maximumLength||""} onChange={e=>setPlaceholder(i,"maximumLength",e.target.value?Number(e.target.value):null)} placeholder="Maximum length"/><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.isRequired} onChange={e=>setPlaceholder(i,"isRequired",e.target.checked)}/>Required</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.autoFit} onChange={e=>setPlaceholder(i,"autoFit",e.target.checked)}/>Auto-fit text</label><button onClick={()=>removePlaceholder(i)} className="text-left text-sm text-red-700">Remove field</button></div>)}</div>}
    </section>
    <style>{`.tool{display:inline-flex;align-items:center;gap:.4rem;border:1px solid #dce5df;border-radius:.5rem;background:#fff;padding:.48rem .65rem;font-size:.75rem;color:#183b35}.tool:hover{background:#f5f8f5}.tool:disabled{opacity:.4}`}</style>
  </div>;
}
