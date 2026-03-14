// ==============================
// STATE
// ==============================
const S = {
  page: 'dashboard',
  statusFilter: 'all',
  selectedWarehouse: null,
  products: [
    {id:'P001',name:'Steel Rods',sku:'STL-ROD-001',category:'Raw Materials',uom:'kg',stock:77,location:'Main Warehouse',reorder:20},
    {id:'P002',name:'Office Chairs',sku:'FRN-CHR-002',category:'Furniture',uom:'pcs',stock:45,location:'Warehouse B',reorder:10},
    {id:'P003',name:'Copper Wire',sku:'ELC-CWR-003',category:'Electrical',uom:'m',stock:8,location:'Main Warehouse',reorder:50},
    {id:'P004',name:'Safety Helmets',sku:'SAF-HLM-004',category:'Safety',uom:'pcs',stock:0,location:'Warehouse B',reorder:15},
    {id:'P005',name:'Motor Oil 5W40',sku:'LUB-MOT-005',category:'Lubricants',uom:'L',stock:200,location:'Main Warehouse',reorder:30},
    {id:'P006',name:'Angle Grinders',sku:'TLS-AGR-006',category:'Tools',uom:'pcs',stock:12,location:'Production Floor',reorder:5},
    {id:'P007',name:'PVC Pipes 2"',sku:'PLB-PVC-007',category:'Plumbing',uom:'m',stock:3,location:'Warehouse B',reorder:20},
  ],
  receipts: [
    {id:'REC-001',supplier:'MetalCo Ltd',date:'2026-03-10',status:'done',items:[{sku:'STL-ROD-001',qty:100}]},
    {id:'REC-002',supplier:'Furniture World',date:'2026-03-12',status:'ready',items:[{sku:'FRN-CHR-002',qty:50}]},
    {id:'REC-003',supplier:'ElectroParts',date:'2026-03-14',status:'waiting',items:[{sku:'ELC-CWR-003',qty:200}]},
    {id:'REC-004',supplier:'SafeGear Inc',date:'2026-03-15',status:'draft',items:[{sku:'SAF-HLM-004',qty:30}]},
  ],
  deliveries: [
    {id:'DEL-001',customer:'Acme Corp',date:'2026-03-11',status:'done',items:[{sku:'STL-ROD-001',qty:20}]},
    {id:'DEL-002',customer:'BuildRight Co',date:'2026-03-13',status:'ready',items:[{sku:'FRN-CHR-002',qty:5}]},
    {id:'DEL-003',customer:'SafeWorks Ltd',date:'2026-03-15',status:'draft',items:[{sku:'SAF-HLM-004',qty:10}]},
  ],
  transfers: [
    {id:'TRF-001',from:'Main Warehouse',to:'Production Floor',date:'2026-03-09',status:'done',items:[{sku:'STL-ROD-001',qty:3}]},
    {id:'TRF-002',from:'Warehouse B',to:'Main Warehouse',date:'2026-03-14',status:'ready',items:[{sku:'FRN-CHR-002',qty:5}]},
  ],
  adjustments: [
    {id:'ADJ-001',productId:'P001',product:'STL-ROD-001',reason:'Physical Count',oldQty:80,newQty:77,date:'2026-03-13',note:'3kg damaged'},
    {id:'ADJ-002',productId:'P003',product:'ELC-CWR-003',reason:'Damaged Goods',oldQty:12,newQty:8,date:'2026-03-14',note:'4m written off'},
  ],
  warehouses: ['Main Warehouse','Warehouse B','Production Floor','Rack A','Rack B'],
  categories: ['Raw Materials','Furniture','Electrical','Safety','Lubricants','Tools','Plumbing'],
  ledger: [
    {date:'2026-03-10',type:'Receipt',ref:'REC-001',product:'Steel Rods',qty:+100,loc:'Main Warehouse'},
    {date:'2026-03-11',type:'Delivery',ref:'DEL-001',product:'Steel Rods',qty:-20,loc:'Main Warehouse'},
    {date:'2026-03-13',type:'Adjustment',ref:'ADJ-001',product:'Steel Rods',qty:-3,loc:'Main Warehouse'},
    {date:'2026-03-09',type:'Transfer',ref:'TRF-001',product:'Steel Rods',qty:-3,loc:'Main Warehouse → Production Floor'},
    {date:'2026-03-12',type:'Receipt',ref:'REC-002',product:'Office Chairs',qty:+50,loc:'Warehouse B'},
    {date:'2026-03-13',type:'Delivery',ref:'DEL-002',product:'Office Chairs',qty:-5,loc:'Warehouse B'},
    {date:'2026-03-14',type:'Adjustment',ref:'ADJ-002',product:'Copper Wire',qty:-4,loc:'Main Warehouse'},
  ]
};

// ==============================
// HELPERS
// ==============================
function badge(s){
  const m={draft:'b-draft',waiting:'b-waiting',ready:'b-ready',done:'b-done',canceled:'b-canceled'};
  return`<span class="badge ${m[s]||'b-draft'}">${s.toUpperCase()}</span>`;
}
function qtyBadge(n){return`<span class="${n>0?'qty-pos':'qty-neg'}">${n>0?'+':''}${n}</span>`;}
function today(){return new Date().toISOString().slice(0,10);}
function genId(prefix,arr){return`${prefix}-${String(arr.length+101).padStart(3,'0')}`;}

// ==============================
// NAVIGATION
// ==============================
const PAGE_CONFIG = {
  dashboard:{title:'Dashboard',btn:''},
  products:{title:'Products',btn:'+ Add Product'},
  receipts:{title:'Receipts',btn:'+ New Receipt'},
  deliveries:{title:'Delivery Orders',btn:'+ New Delivery'},
  transfers:{title:'Internal Transfers',btn:'+ New Transfer'},
  adjustments:{title:'Stock Adjustments',btn:'+ New Adjustment'},
  history:{title:'Move History',btn:''},
  warehouses:{title:'Warehouses',btn:'+ Add Location'},
};

function navigate(page){
  S.page = page;
  S.statusFilter = 'all';
  S.selectedWarehouse = null;
  document.getElementById('search-input').value = '';
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  const nav = document.getElementById('nav-'+page);
  if(nav) nav.classList.add('active');
  const cfg = PAGE_CONFIG[page]||{title:page,btn:''};
  document.getElementById('page-title').textContent = cfg.title;
  const btn = document.getElementById('topbar-btn');
  if(cfg.btn){btn.textContent=cfg.btn;btn.style.display='';}
  else btn.style.display='none';
  render();
}

function topbarAction(){
  const m={products:openAddProduct,receipts:openNewReceipt,deliveries:openNewDelivery,transfers:openNewTransfer,adjustments:openNewAdjustment,warehouses:openAddWarehouse};
  if(m[S.page]) m[S.page]();
}

function handleSearch(v){render(v);}

// ==============================
// RENDER ROUTER
// ==============================
function render(search=''){
  const el = document.getElementById('content');
  el.innerHTML = '';
  const fns = {
    dashboard:renderDashboard,products:renderProducts,
    receipts:()=>renderOps('receipts',S.receipts),
    deliveries:()=>renderOps('deliveries',S.deliveries),
    transfers:()=>renderOps('transfers',S.transfers),
    adjustments:renderAdjustments,history:renderHistory,
    warehouses:()=>S.selectedWarehouse?renderWarehouseDetail(S.selectedWarehouse,search):renderWarehouses(search)
  };
  el.innerHTML = (fns[S.page]||renderDashboard)(search);
}

// ==============================
// DASHBOARD
// ==============================
function renderDashboard(){
  const total=S.products.length;
  const low=S.products.filter(p=>p.stock>0&&p.stock<=p.reorder).length;
  const out=S.products.filter(p=>p.stock===0).length;
  const pendR=S.receipts.filter(r=>!['done','canceled'].includes(r.status)).length;
  const pendD=S.deliveries.filter(d=>!['done','canceled'].includes(d.status)).length;
  const ledger=[...S.ledger].reverse().slice(0,8);
  const alerts=S.products.filter(p=>p.stock<=p.reorder);
  return`
<div class="kpi-grid">
  <div class="kpi blue"><div class="kpi-icon">⊞</div><div class="kpi-label">Total Products</div><div class="kpi-val">${total}</div><div class="kpi-sub">in catalog</div></div>
  <div class="kpi ${low>0?'amber':'green'}"><div class="kpi-icon">⚡</div><div class="kpi-label">Low Stock</div><div class="kpi-val">${low}</div><div class="kpi-sub">below reorder</div></div>
  <div class="kpi ${out>0?'red':'green'}"><div class="kpi-icon">⊗</div><div class="kpi-label">Out of Stock</div><div class="kpi-val">${out}</div><div class="kpi-sub">need restocking</div></div>
  <div class="kpi ${pendR>0?'amber':'green'}"><div class="kpi-icon">↓</div><div class="kpi-label">Pending Receipts</div><div class="kpi-val">${pendR}</div><div class="kpi-sub">to receive</div></div>
  <div class="kpi ${pendD>0?'amber':'green'}"><div class="kpi-icon">↑</div><div class="kpi-label">Pending Deliveries</div><div class="kpi-val">${pendD}</div><div class="kpi-sub">to ship</div></div>
</div>
<div class="grid-2">
  <div class="card">
    <div class="card-title">Recent Stock Movements</div>
    <div class="tbl-wrap"><table>
      <tr><th>Date</th><th>Type</th><th>Ref</th><th>Product</th><th>Δ Qty</th></tr>
      ${ledger.map(l=>`<tr>
        <td class="mono" style="color:var(--text3);font-size:11px">${l.date}</td>
        <td class="mv-${l.type.toLowerCase()}" style="font-weight:500">${l.type}</td>
        <td class="mono" style="color:var(--accent-light);font-size:11px">${l.ref}</td>
        <td>${l.product}</td>
        <td>${qtyBadge(l.qty)}</td>
      </tr>`).join('')}
    </table></div>
  </div>
  <div class="card">
    <div class="card-header">
      <div class="card-title">Stock Alerts</div>
      ${alerts.length?`<span class="badge b-out">${alerts.length} items</span>`:''}
    </div>
    ${alerts.length===0?`<div class="empty"><div class="empty-icon">✓</div>All levels healthy</div>`:
    alerts.map(p=>`
    <div style="margin-bottom:13px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
        <span style="font-weight:500;color:${p.stock===0?'var(--red-light)':'var(--amber-light)'}">${p.name}</span>
        <span class="mono" style="font-size:11px;color:var(--text3)">${p.stock} / ${p.reorder} ${p.uom}</span>
      </div>
      <div class="pbar-wrap"><div class="pbar-fill" style="width:${p.reorder?Math.min(100,p.stock/p.reorder*100):0}%;background:${p.stock===0?'var(--red-light)':'var(--amber-light)'}"></div></div>
    </div>`).join('')}
    <button class="btn btn-ghost btn-sm" style="margin-top:6px" onclick="navigate('products')">View all →</button>
  </div>
</div>
<div class="grid-3" style="margin-top:0">
  <div class="card" style="cursor:pointer" onclick="navigate('receipts')">
    <div class="card-title">Receipts</div>
    ${S.receipts.slice(-3).reverse().map(r=>`
    <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)">
      <span class="mono" style="color:var(--accent-light);font-size:11px">${r.id}</span>
      <span style="color:var(--text3);font-size:11px;flex:1;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.supplier}</span>
      ${badge(r.status)}
    </div>`).join('')}
  </div>
  <div class="card" style="cursor:pointer" onclick="navigate('deliveries')">
    <div class="card-title">Deliveries</div>
    ${S.deliveries.slice(-3).reverse().map(d=>`
    <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)">
      <span class="mono" style="color:var(--accent-light);font-size:11px">${d.id}</span>
      <span style="color:var(--text3);font-size:11px;flex:1;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${d.customer}</span>
      ${badge(d.status)}
    </div>`).join('')}
  </div>
  <div class="card" style="cursor:pointer" onclick="navigate('transfers')">
    <div class="card-title">Transfers</div>
    ${S.transfers.slice(-3).reverse().map(t=>`
    <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)">
      <span class="mono" style="color:var(--accent-light);font-size:11px">${t.id}</span>
      <span style="color:var(--text3);font-size:11px;flex:1;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.from}→${t.to}</span>
      ${badge(t.status)}
    </div>`).join('')}
  </div>
</div>`;
}

// ==============================
// PRODUCTS
// ==============================
function renderProducts(search=''){
  let prods=[...S.products];
  if(search)prods=prods.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())||p.sku.toLowerCase().includes(search.toLowerCase())||p.category.toLowerCase().includes(search.toLowerCase()));
  return`
<div class="card">
  <div class="card-header">
    <div class="card-title">Product Catalog (${prods.length})</div>
    <span style="font-size:11px;color:var(--text3)">${S.products.filter(p=>p.stock===0).length} out of stock · ${S.products.filter(p=>p.stock>0&&p.stock<=p.reorder).length} low</span>
  </div>
  <div class="tbl-wrap"><table>
    <tr><th>SKU</th><th>Product Name</th><th>Category</th><th>UOM</th><th>Stock Qty</th><th>Location</th><th>Reorder At</th><th>Status</th><th></th></tr>
    ${prods.length===0?`<tr><td colspan="9"><div class="empty"><div class="empty-icon">⊞</div>No products found</div></td></tr>`:
    prods.map(p=>{
      const isOut=p.stock===0,isLow=p.stock>0&&p.stock<=p.reorder;
      return`<tr>
        <td class="sku">${p.sku}</td>
        <td style="font-weight:500">${p.name}</td>
        <td style="color:var(--text2)">${p.category}</td>
        <td class="mono" style="color:var(--text3)">${p.uom}</td>
        <td><span class="qty-big" style="color:${isOut?'var(--red-light)':isLow?'var(--amber-light)':'var(--text)'}">${p.stock}</span></td>
        <td style="color:var(--text3);font-size:11px">${p.location}</td>
        <td class="mono" style="color:var(--text3)">${p.reorder}</td>
        <td>${isOut?'<span class="badge b-out">OUT</span>':isLow?'<span class="badge b-low">LOW</span>':'<span class="badge b-instock">OK</span>'}</td>
        <td><button class="btn btn-ghost btn-sm" onclick="editProduct('${p.id}')">Edit</button></td>
      </tr>`;
    }).join('')}
  </table></div>
</div>`;
}

// ==============================
// OPERATIONS (Receipts/Deliveries/Transfers)
// ==============================
function renderOps(type,data,search=''){
  let ops=[...data];
  if(S.statusFilter!=='all')ops=ops.filter(o=>o.status===S.statusFilter);
  if(search)ops=ops.filter(o=>o.id.toLowerCase().includes(search.toLowerCase())||(o.supplier||o.customer||o.from||'').toLowerCase().includes(search.toLowerCase()));
  ops=ops.reverse();
  const isR=type==='receipts',isD=type==='deliveries',isT=type==='transfers';
  const col=isR?'Supplier':isD?'Customer':'Route';
  const statuses=['all','draft','waiting','ready','done','canceled'];
  return`
<div class="filter-bar">
  <span class="filter-label">Status:</span>
  ${statuses.map(s=>`<div class="fpill ${S.statusFilter===s?'active':''}" onclick="setFilter('${s}')">${s==='all'?'All':s.charAt(0).toUpperCase()+s.slice(1)}</div>`).join('')}
</div>
<div class="card">
  <div class="card-header">
    <div class="card-title">${PAGE_CONFIG[type]?.title} (${ops.length})</div>
  </div>
  <div class="tbl-wrap"><table>
    <tr><th>Reference</th><th>${col}</th><th>Date</th><th>Lines</th><th>Status</th><th>Actions</th></tr>
    ${ops.length===0?`<tr><td colspan="6"><div class="empty"><div class="empty-icon">≡</div>No records match filter</div></td></tr>`:
    ops.map(o=>{
      const party=isR?o.supplier:isD?o.customer:`${o.from} → ${o.to}`;
      return`<tr>
        <td class="sku">${o.id}</td>
        <td style="font-weight:500">${party}</td>
        <td class="mono" style="color:var(--text3);font-size:11px">${o.date}</td>
        <td style="color:var(--text3)">${o.items.length} line${o.items.length>1?'s':''}</td>
        <td>${badge(o.status)}</td>
        <td>
          <div style="display:flex;gap:5px">
            <button class="btn btn-ghost btn-sm" onclick="viewOp('${type}','${o.id}')">View</button>
            ${!['done','canceled'].includes(o.status)?`<button class="btn btn-success btn-sm" onclick="validateOp('${type}','${o.id}')">Validate</button>`:''}
          </div>
        </td>
      </tr>`;
    }).join('')}
  </table></div>
</div>`;
}

function setFilter(s){S.statusFilter=s;render();}

// ==============================
// ADJUSTMENTS
// ==============================
function renderAdjustments(search=''){
  let adj=[...S.adjustments].reverse();
  if(search)adj=adj.filter(a=>a.product.toLowerCase().includes(search.toLowerCase())||a.id.toLowerCase().includes(search.toLowerCase()));
  return`
<div class="card">
  <div class="card-title">Stock Adjustments (${adj.length})</div>
  <div class="tbl-wrap"><table>
    <tr><th>Ref</th><th>SKU</th><th>Reason</th><th>Was</th><th>Now</th><th>Delta</th><th>Date</th><th>Note</th></tr>
    ${adj.length===0?`<tr><td colspan="8"><div class="empty"><div class="empty-icon">∓</div>No adjustments recorded</div></td></tr>`:
    adj.map(a=>{const d=a.newQty-a.oldQty;return`<tr>
      <td class="sku">${a.id}</td>
      <td class="sku">${a.product}</td>
      <td>${a.reason}</td>
      <td class="mono" style="color:var(--text3)">${a.oldQty}</td>
      <td class="mono" style="font-weight:700">${a.newQty}</td>
      <td>${qtyBadge(d)}</td>
      <td class="mono" style="color:var(--text3);font-size:11px">${a.date}</td>
      <td style="color:var(--text3)">${a.note||'—'}</td>
    </tr>`;}).join('')}
  </table></div>
</div>`;
}

// ==============================
// HISTORY
// ==============================
function renderHistory(search=''){
  let ledger=[...S.ledger].reverse();
  if(search)ledger=ledger.filter(l=>l.product.toLowerCase().includes(search.toLowerCase())||l.ref.toLowerCase().includes(search.toLowerCase())||l.type.toLowerCase().includes(search.toLowerCase()));
  return`
<div class="card">
  <div class="card-title">Stock Ledger — All Movements (${ledger.length})</div>
  <div class="tbl-wrap"><table>
    <tr><th>Date</th><th>Type</th><th>Reference</th><th>Product</th><th>Qty Change</th><th>Location</th></tr>
    ${ledger.length===0?`<tr><td colspan="6"><div class="empty"><div class="empty-icon">≡</div>No movements found</div></td></tr>`:
    ledger.map(l=>`<tr>
      <td class="mono" style="color:var(--text3);font-size:11px">${l.date}</td>
      <td class="mv-${l.type.toLowerCase()}" style="font-weight:600;font-family:var(--mono)">${l.type}</td>
      <td class="sku">${l.ref}</td>
      <td style="font-weight:500">${l.product}</td>
      <td>${qtyBadge(l.qty)}</td>
      <td style="color:var(--text3);font-size:11px">${l.loc}</td>
    </tr>`).join('')}
  </table></div>
</div>`;
}

// ==============================
// WAREHOUSES
// ==============================
function renderWarehouses(search=''){
  let warehouses=[...S.warehouses];
  if(search)warehouses=warehouses.filter(w=>w.toLowerCase().includes(search.toLowerCase()));
  return`
<div style="margin-bottom:18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">
  <span style="font-size:11px;color:var(--text3);font-family:var(--mono)">${S.warehouses.length} locations · ${S.products.length} total products</span>
</div>
<div class="grid-3">
  ${warehouses.map(w=>{
    const prods=S.products.filter(p=>p.location===w);
    const total=prods.reduce((a,p)=>a+p.stock,0);
    const low=prods.filter(p=>p.stock>0&&p.stock<=p.reorder).length;
    const out=prods.filter(p=>p.stock===0).length;
    const cats=[...new Set(prods.map(p=>p.category))].slice(0,3);
    return`<div class="wh-card" onclick="openWarehouse('${w.replace(/'/g,"\\'")}')">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">
        <div class="wh-icon" style="margin:0">◫</div>
        ${out>0?`<span class="badge b-out">${out} out</span>`:low>0?`<span class="badge b-low">${low} low</span>`:prods.length>0?`<span class="badge b-instock">OK</span>`:'<span class="badge b-draft">Empty</span>'}
      </div>
      <div class="wh-name">${w}</div>
      <div class="wh-meta" style="margin-bottom:10px">
        ${prods.length} product${prods.length!==1?'s':''} &nbsp;·&nbsp; ${total.toLocaleString()} units total
      </div>
      ${cats.length>0?`<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px">${cats.map(c=>`<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:var(--bg4);color:var(--text3);font-family:var(--mono)">${c}</span>`).join('')}${prods.length>3?`<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:var(--bg4);color:var(--text3);font-family:var(--mono)">+${prods.length-3} more</span>`:''}</div>`:''}
      <div class="pbar-wrap"><div class="pbar-fill" style="width:${S.products.length?Math.min(100,prods.length/S.products.length*100):0}%;background:var(--accent)"></div></div>
      <div style="margin-top:10px;font-size:10px;color:var(--accent-light);font-family:var(--mono);opacity:.7">Click to view products →</div>
    </div>`;
  }).join('')}
</div>`;
}

function openWarehouse(name){
  S.selectedWarehouse=name;
  document.getElementById('page-title').textContent=name;
  const btn=document.getElementById('topbar-btn');
  btn.textContent='+ Add Product';btn.style.display='';
  document.getElementById('search-input').value='';
  render();
}

function closeWarehouse(){
  S.selectedWarehouse=null;
  document.getElementById('page-title').textContent='Warehouses';
  const btn=document.getElementById('topbar-btn');
  btn.textContent='+ Add Location';btn.style.display='';
  document.getElementById('search-input').value='';
  render();
}

function renderWarehouseDetail(whName, search=''){
  let prods=S.products.filter(p=>p.location===whName);
  if(search)prods=prods.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())||p.sku.toLowerCase().includes(search.toLowerCase())||p.category.toLowerCase().includes(search.toLowerCase()));

  const total=prods.reduce((a,p)=>a+p.stock,0);
  const low=prods.filter(p=>p.stock>0&&p.stock<=p.reorder).length;
  const out=prods.filter(p=>p.stock===0).length;
  const ok=prods.filter(p=>p.stock>p.reorder).length;
  const cats=[...new Set(S.products.filter(p=>p.location===whName).map(p=>p.category))];

  // Recent movements for this warehouse
  const recentMoves=S.ledger.filter(l=>l.loc===whName||l.loc.includes(whName)).reverse().slice(0,5);

  return`
<!-- Breadcrumb -->
<div style="display:flex;align-items:center;gap:8px;margin-bottom:18px;font-family:var(--mono);font-size:12px">
  <span class="auth-link" onclick="closeWarehouse()" style="color:var(--text3)">Warehouses</span>
  <span style="color:var(--text4)">›</span>
  <span style="color:var(--text)">${whName}</span>
</div>

<!-- KPI Row -->
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px">
  <div class="kpi blue"><div class="kpi-label">Total Products</div><div class="kpi-val">${S.products.filter(p=>p.location===whName).length}</div><div class="kpi-sub">in this location</div></div>
  <div class="kpi blue"><div class="kpi-label">Total Units</div><div class="kpi-val">${total.toLocaleString()}</div><div class="kpi-sub">across all SKUs</div></div>
  <div class="kpi ${low>0||out>0?'amber':'green'}"><div class="kpi-label">Low / Out</div><div class="kpi-val">${low+out}</div><div class="kpi-sub">${low} low · ${out} out</div></div>
  <div class="kpi green"><div class="kpi-label">Healthy Stock</div><div class="kpi-val">${ok}</div><div class="kpi-sub">above reorder level</div></div>
</div>

<div class="grid-2" style="gap:18px">
  <!-- Product Table -->
  <div class="card" style="grid-column:1/3">
    <div class="card-header">
      <div class="card-title">Products in ${whName}</div>
      <div style="display:flex;gap:6px;align-items:center">
        ${cats.map(c=>`<span class="fpill active" style="font-size:10px;padding:2px 9px;cursor:default;background:var(--bg4);border-color:var(--border);color:var(--text3)">${c}</span>`).join('')}
      </div>
    </div>
    ${prods.length===0?`<div class="empty"><div class="empty-icon">◫</div>${search?'No products match your search':'No products in this location'}</div>`:`
    <div class="tbl-wrap"><table>
      <tr><th>SKU</th><th>Product Name</th><th>Category</th><th>UOM</th><th>Stock Qty</th><th>Reorder At</th><th>Status</th><th>Actions</th></tr>
      ${prods.map(p=>{
        const isOut=p.stock===0,isLow=p.stock>0&&p.stock<=p.reorder;
        const pct=p.reorder?Math.min(100,p.stock/p.reorder*100):100;
        return`<tr>
          <td class="sku">${p.sku}</td>
          <td style="font-weight:500">${p.name}</td>
          <td style="color:var(--text2)">${p.category}</td>
          <td class="mono" style="color:var(--text3)">${p.uom}</td>
          <td>
            <div style="display:flex;align-items:center;gap:10px">
              <span class="qty-big" style="color:${isOut?'var(--red-light)':isLow?'var(--amber-light)':'var(--text)'}">${p.stock}</span>
              <div style="width:60px">
                <div class="pbar-wrap"><div class="pbar-fill" style="width:${pct}%;background:${isOut?'var(--red-light)':isLow?'var(--amber-light)':'var(--green-light)'}"></div></div>
              </div>
            </div>
          </td>
          <td class="mono" style="color:var(--text3)">${p.reorder}</td>
          <td>${isOut?'<span class="badge b-out">OUT</span>':isLow?'<span class="badge b-low">LOW</span>':'<span class="badge b-instock">OK</span>'}</td>
          <td>
            <div style="display:flex;gap:4px">
              <button class="btn btn-ghost btn-sm" onclick="editProduct('${p.id}')">Edit</button>
              <button class="btn btn-ghost btn-sm" style="color:var(--accent-light)" onclick="quickTransfer('${p.id}')">Transfer</button>
            </div>
          </td>
        </tr>`;
      }).join('')}
    </table></div>`}
  </div>

  <!-- Sidebar: Recent movements + Category breakdown -->
  <div style="display:flex;flex-direction:column;gap:14px">
    <!-- Category breakdown -->
    <div class="card">
      <div class="card-title">Stock by Category</div>
      ${cats.length===0?`<div style="color:var(--text3);font-size:12px">No products here yet</div>`:`
      ${cats.map(c=>{
        const cp=S.products.filter(p=>p.location===whName&&p.category===c);
        const cs=cp.reduce((a,p)=>a+p.stock,0);
        const pct=total>0?Math.round(cs/total*100):0;
        return`<div style="margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span style="font-size:12px;color:var(--text2)">${c}</span>
            <span class="mono" style="font-size:11px;color:var(--text3)">${cp.length} items · ${cs} units</span>
          </div>
          <div class="pbar-wrap"><div class="pbar-fill" style="width:${pct}%;background:var(--accent)"></div></div>
        </div>`;
      }).join('')}`}
    </div>

    <!-- Recent movements -->
    <div class="card">
      <div class="card-title">Recent Movements</div>
      ${recentMoves.length===0?`<div style="color:var(--text3);font-size:12px">No recent movements</div>`:`
      ${recentMoves.map(l=>`
      <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">
        <div>
          <div style="font-size:11px;font-weight:500;color:var(--text)" class="mv-${l.type.toLowerCase()}">${l.type}</div>
          <div style="font-size:10px;color:var(--text3);font-family:var(--mono)">${l.ref} · ${l.date}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:12px">${qtyBadge(l.qty)}</div>
          <div style="font-size:10px;color:var(--text3)">${l.product}</div>
        </div>
      </div>`).join('')}`}
    </div>

    <!-- Quick actions -->
    <div class="card">
      <div class="card-title">Quick Actions</div>
      <div style="display:flex;flex-direction:column;gap:7px">
        <button class="btn btn-ghost" style="justify-content:flex-start" onclick="S.page='receipts';S.selectedWarehouse=null;navigate('receipts')">↓ &nbsp;New Receipt into ${whName.split(' ')[0]}</button>
        <button class="btn btn-ghost" style="justify-content:flex-start" onclick="S.page='transfers';S.selectedWarehouse=null;navigate('transfers')">⇄ &nbsp;New Transfer from ${whName.split(' ')[0]}</button>
        <button class="btn btn-ghost" style="justify-content:flex-start" onclick="S.page='adjustments';S.selectedWarehouse=null;navigate('adjustments')">∓ &nbsp;Stock Adjustment</button>
      </div>
    </div>
  </div>
</div>`;
}

function quickTransfer(productId){
  S.selectedWarehouse=null;
  openNewTransfer(productId);
}

// ==============================
// MODALS
// ==============================
function openModal(title,body,actions){
  document.getElementById('modal-title').textContent=title;
  document.getElementById('modal-body').innerHTML=body;
  document.getElementById('modal-actions').innerHTML=actions;
  document.getElementById('modal-overlay').classList.add('open');
}
function closeModal(){document.getElementById('modal-overlay').classList.remove('open');}
function overlayClose(e){if(e.target.id==='modal-overlay')closeModal();}

function toast(msg,ok=true){
  const el=document.getElementById('alert-bar');
  el.textContent=msg;
  el.style.cssText=`display:block;background:${ok?'var(--green)':'var(--red)'};color:#fff;padding:12px 18px;border-radius:9px;position:fixed;bottom:20px;right:20px;z-index:300;font-family:var(--mono);font-size:12px;font-weight:600;box-shadow:0 8px 30px rgba(0,0,0,.5);animation:slideAlert .25s ease`;
  clearTimeout(el._t);
  el._t=setTimeout(()=>el.style.display='none',3000);
}

// ADD PRODUCT
function openAddProduct(){
  openModal('Add New Product',`
<div class="form-row">
  <div class="form-group"><label class="lbl">Product Name *</label><input id="pname" placeholder="e.g. Steel Rods"/></div>
  <div class="form-group"><label class="lbl">SKU / Code</label><input id="psku" placeholder="e.g. STL-ROD-001"/></div>
</div>
<div class="form-row">
  <div class="form-group"><label class="lbl">Category</label><select id="pcat">${S.categories.map(c=>`<option>${c}</option>`).join('')}</select></div>
  <div class="form-group"><label class="lbl">Unit of Measure</label><select id="puom"><option>kg</option><option>pcs</option><option>m</option><option>L</option><option>box</option><option>ton</option></select></div>
</div>
<div class="form-row">
  <div class="form-group"><label class="lbl">Initial Stock</label><input id="pstock" type="number" value="0" min="0"/></div>
  <div class="form-group"><label class="lbl">Reorder Level</label><input id="preorder" type="number" value="10" min="0"/></div>
</div>
<div class="form-group"><label class="lbl">Warehouse Location</label><select id="ploc">${S.warehouses.map(w=>`<option>${w}</option>`).join('')}</select></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
 <button class="btn btn-primary" onclick="saveProduct()">Save Product</button>`);
}

function saveProduct(){
  const name=document.getElementById('pname').value.trim();
  if(!name){toast('Product name is required',false);return;}
  const sku=document.getElementById('psku').value.trim()||'SKU-'+Date.now();
  const id='P'+String(S.products.length+1).padStart(3,'0');
  const stock=parseInt(document.getElementById('pstock').value)||0;
  const loc=document.getElementById('ploc').value;
  S.products.push({id,name,sku,category:document.getElementById('pcat').value,uom:document.getElementById('puom').value,stock,location:loc,reorder:parseInt(document.getElementById('preorder').value)||10});
  if(stock>0)S.ledger.push({date:today(),type:'Receipt',ref:'INIT',product:name,qty:stock,loc});
  closeModal();toast('Product added ✓');render();
}

// EDIT PRODUCT
function editProduct(id){
  const p=S.products.find(x=>x.id===id);
  if(!p)return;
  openModal(`Edit: ${p.name}`,`
<div class="form-row">
  <div class="form-group"><label class="lbl">Name</label><input id="epn" value="${p.name}"/></div>
  <div class="form-group"><label class="lbl">SKU (read-only)</label><input value="${p.sku}" readonly style="opacity:.5;cursor:not-allowed"/></div>
</div>
<div class="form-row">
  <div class="form-group"><label class="lbl">Stock Quantity</label><input id="epstock" type="number" value="${p.stock}" min="0"/></div>
  <div class="form-group"><label class="lbl">Reorder Level</label><input id="epreorder" type="number" value="${p.reorder}" min="0"/></div>
</div>
<div class="form-group"><label class="lbl">Location</label><select id="eploc">${S.warehouses.map(w=>`<option ${w===p.location?'selected':''}>${w}</option>`).join('')}</select></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
 <button class="btn btn-primary" onclick="saveEditProduct('${id}')">Save Changes</button>`);
}

function saveEditProduct(id){
  const p=S.products.find(x=>x.id===id);
  p.name=document.getElementById('epn').value||p.name;
  const ns=parseInt(document.getElementById('epstock').value);
  if(!isNaN(ns)&&ns!==p.stock){
    const delta=ns-p.stock;
    S.ledger.push({date:today(),type:'Adjustment',ref:'MAN-ADJ',product:p.name,qty:delta,loc:p.location});
    p.stock=ns;
  }
  p.reorder=parseInt(document.getElementById('epreorder').value)||p.reorder;
  p.location=document.getElementById('eploc').value;
  closeModal();toast('Product updated ✓');render();
}

// NEW RECEIPT
function openNewReceipt(){
  openModal('New Receipt',`
<div class="form-row">
  <div class="form-group"><label class="lbl">Supplier Name</label><input id="rsup" placeholder="Supplier..."/></div>
  <div class="form-group"><label class="lbl">Date</label><input id="rdate" type="date" value="${today()}"/></div>
</div>
<div class="form-group" style="margin-bottom:12px"><label class="lbl">Product</label><select id="rprod">${S.products.map(p=>`<option value="${p.sku}">${p.name} [${p.sku}]</option>`).join('')}</select></div>
<div class="form-group"><label class="lbl">Quantity Received</label><input id="rqty" type="number" value="1" min="1"/></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
 <button class="btn btn-primary" onclick="saveReceipt()">Create Receipt</button>`);
}

function saveReceipt(){
  const sup=document.getElementById('rsup').value.trim()||'Unknown Supplier';
  const sku=document.getElementById('rprod').value;
  const qty=parseInt(document.getElementById('rqty').value)||1;
  const date=document.getElementById('rdate').value;
  const id=genId('REC',S.receipts);
  S.receipts.push({id,supplier:sup,date,status:'draft',items:[{sku,qty}]});
  closeModal();toast('Receipt created (Draft)');render();
}

// NEW DELIVERY
function openNewDelivery(){
  openModal('New Delivery Order',`
<div class="form-row">
  <div class="form-group"><label class="lbl">Customer</label><input id="dcust" placeholder="Customer name..."/></div>
  <div class="form-group"><label class="lbl">Date</label><input id="ddate" type="date" value="${today()}"/></div>
</div>
<div class="form-group" style="margin-bottom:12px"><label class="lbl">Product</label><select id="dprod">${S.products.map(p=>`<option value="${p.sku}">${p.name} [Stock: ${p.stock} ${p.uom}]</option>`).join('')}</select></div>
<div class="form-group"><label class="lbl">Quantity to Ship</label><input id="dqty" type="number" value="1" min="1"/></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
 <button class="btn btn-primary" onclick="saveDelivery()">Create Delivery</button>`);
}

function saveDelivery(){
  const cust=document.getElementById('dcust').value.trim()||'Unknown Customer';
  const sku=document.getElementById('dprod').value;
  const qty=parseInt(document.getElementById('dqty').value)||1;
  const date=document.getElementById('ddate').value;
  const id=genId('DEL',S.deliveries);
  S.deliveries.push({id,customer:cust,date,status:'draft',items:[{sku,qty}]});
  closeModal();toast('Delivery Order created (Draft)');render();
}

// NEW TRANSFER
function openNewTransfer(preProductId=''){
  const wOpts=S.warehouses.map(w=>`<option>${w}</option>`).join('');
  openModal('New Internal Transfer',`
<div class="form-row">
  <div class="form-group"><label class="lbl">From Location</label><select id="tfrom">${wOpts}</select></div>
  <div class="form-group"><label class="lbl">To Location</label><select id="tto">${wOpts}</select></div>
</div>
<div class="form-group" style="margin-bottom:12px"><label class="lbl">Product</label><select id="tprod">${S.products.map(p=>`<option value="${p.sku}" ${p.id===preProductId?'selected':''}>${p.name} [${p.stock} ${p.uom}]</option>`).join('')}</select></div>
<div class="form-group"><label class="lbl">Quantity</label><input id="tqty" type="number" value="1" min="1"/></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
 <button class="btn btn-primary" onclick="saveTransfer()">Create Transfer</button>`);
  // Pre-fill from location if coming from warehouse detail
  if(preProductId){
    const prod=S.products.find(p=>p.id===preProductId);
    if(prod){
      const fromSel=document.getElementById('tfrom');
      for(let i=0;i<fromSel.options.length;i++){if(fromSel.options[i].value===prod.location){fromSel.selectedIndex=i;break;}}
    }
  }
}

function saveTransfer(){
  const from=document.getElementById('tfrom').value;
  const to=document.getElementById('tto').value;
  if(from===to){toast('Source and destination must be different',false);return;}
  const sku=document.getElementById('tprod').value;
  const qty=parseInt(document.getElementById('tqty').value)||1;
  const id=genId('TRF',S.transfers);
  S.transfers.push({id,from,to,date:today(),status:'draft',items:[{sku,qty}]});
  closeModal();toast('Transfer created (Draft)');render();
}

// NEW ADJUSTMENT
function openNewAdjustment(){
  openModal('Stock Adjustment',`
<p style="color:var(--text3);font-size:12px;margin-bottom:14px">Enter the physical counted quantity. The system will calculate and log the difference.</p>
<div class="form-group" style="margin-bottom:12px"><label class="lbl">Product</label>
<select id="aprod">${S.products.map(p=>`<option value="${p.id}">${p.name} — Current Stock: ${p.stock} ${p.uom}</option>`).join('')}</select></div>
<div class="form-row">
  <div class="form-group"><label class="lbl">Counted Quantity</label><input id="anewqty" type="number" min="0" placeholder="Physical count..."/></div>
  <div class="form-group"><label class="lbl">Reason</label><select id="areason"><option>Physical Count</option><option>Damaged Goods</option><option>Expired Stock</option><option>Found Extra</option><option>System Correction</option><option>Theft / Loss</option></select></div>
</div>
<div class="form-group"><label class="lbl">Notes</label><input id="anote" placeholder="Optional note..."/></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
 <button class="btn btn-primary" onclick="saveAdjustment()">Apply Adjustment</button>`);
}

function saveAdjustment(){
  const pid=document.getElementById('aprod').value;
  const prod=S.products.find(p=>p.id===pid);
  const newQty=parseInt(document.getElementById('anewqty').value);
  if(isNaN(newQty)||newQty<0){toast('Enter a valid quantity',false);return;}
  const reason=document.getElementById('areason').value;
  const note=document.getElementById('anote').value;
  const oldQty=prod.stock;
  const id=genId('ADJ',S.adjustments);
  S.adjustments.push({id,productId:prod.id,product:prod.sku,reason,oldQty,newQty,date:today(),note});
  S.ledger.push({date:today(),type:'Adjustment',ref:id,product:prod.name,qty:newQty-oldQty,loc:prod.location});
  prod.stock=newQty;
  closeModal();toast(`Adjusted: ${oldQty} → ${newQty} (${newQty-oldQty>=0?'+':''}${newQty-oldQty})`);render();
}

// ADD WAREHOUSE
function openAddWarehouse(){
  openModal('Add Warehouse / Location',`
<div class="form-group"><label class="lbl">Location Name</label><input id="wname" placeholder="e.g. Warehouse C, Rack D, Zone 3"/></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
 <button class="btn btn-primary" onclick="saveWarehouse()">Add Location</button>`);
}

function saveWarehouse(){
  const n=document.getElementById('wname').value.trim();
  if(!n){toast('Name required',false);return;}
  if(S.warehouses.includes(n)){toast('Location already exists',false);return;}
  S.warehouses.push(n);closeModal();toast('Location added ✓');render();
}

// VIEW OPERATION DETAIL
function viewOp(type,id){
  const map={receipts:S.receipts,deliveries:S.deliveries,transfers:S.transfers};
  const op=map[type].find(o=>o.id===id);
  if(!op)return;
  const isR=type==='receipts',isD=type==='deliveries',isT=type==='transfers';
  const partyLabel=isR?'Supplier':isD?'Customer':'Route';
  const partyVal=isR?op.supplier:isD?op.customer:`${op.from} → ${op.to}`;
  const itemsHtml=op.items.map(it=>{
    const prod=S.products.find(p=>p.sku===it.sku);
    return`<tr>
      <td class="sku">${it.sku}</td>
      <td>${prod?prod.name:'—'}</td>
      <td class="mono" style="font-weight:700">${it.qty}</td>
      <td style="color:var(--text3)">${prod?prod.uom:'—'}</td>
    </tr>`;
  }).join('');
  const canValidate=!['done','canceled'].includes(op.status);
  openModal(op.id,`
<div style="display:flex;gap:20px;margin-bottom:16px">
  <div><div class="lbl">${partyLabel}</div><div style="margin-top:4px;font-weight:600">${partyVal}</div></div>
  <div><div class="lbl">Date</div><div class="mono" style="margin-top:4px">${op.date}</div></div>
  <div><div class="lbl">Status</div><div style="margin-top:4px">${badge(op.status)}</div></div>
</div>
<div class="divider"></div>
<div class="card-title" style="margin-bottom:8px">Line Items</div>
<div class="tbl-wrap"><table>
  <tr><th>SKU</th><th>Product</th><th>Qty</th><th>UOM</th></tr>
  ${itemsHtml}
</table></div>`,
`<button class="btn btn-ghost" onclick="closeModal()">Close</button>
 ${canValidate?`<button class="btn btn-success" onclick="validateOp('${type}','${id}');closeModal()">✓ Validate & Apply Stock</button>`:''}`);
}

// VALIDATE OPERATION
function validateOp(type,id){
  const map={receipts:S.receipts,deliveries:S.deliveries,transfers:S.transfers};
  const op=map[type].find(o=>o.id===id);
  if(!op||op.status==='done')return;
  let err='';
  op.items.forEach(item=>{
    const prod=S.products.find(p=>p.sku===item.sku);
    if(!prod){err=`SKU ${item.sku} not found`;return;}
    if(type==='receipts'){
      prod.stock+=item.qty;
      S.ledger.push({date:op.date,type:'Receipt',ref:op.id,product:prod.name,qty:+item.qty,loc:prod.location});
    } else if(type==='deliveries'){
      if(prod.stock<item.qty){err=`Insufficient stock for ${prod.name} (need ${item.qty}, have ${prod.stock})`;return;}
      prod.stock=Math.max(0,prod.stock-item.qty);
      S.ledger.push({date:op.date,type:'Delivery',ref:op.id,product:prod.name,qty:-item.qty,loc:prod.location});
    } else if(type==='transfers'){
      S.ledger.push({date:op.date,type:'Transfer',ref:op.id,product:prod.name,qty:item.qty,loc:`${op.from} → ${op.to}`});
    }
  });
  if(err){toast(err,false);return;}
  op.status='done';
  toast(`${op.id} validated — stock updated ✓`);render();
}

// ==============================
// AUTH SYSTEM (Simulated Backend)
// ==============================

// Simulated user database
const AUTH_DB = {
  users: [
    { email: 'admin@coreinventory.com', password: 'Admin@123', name: 'Inv. Manager', role: 'admin', initials: 'IM' },
    { email: 'demo@coreinventory.com', password: 'Demo@1234', name: 'Demo User', role: 'viewer', initials: 'DU' },
  ]
};

let currentUser = null;
let pendingOtp = null;
let otpTimerInterval = null;
let otpFor = null; // 'login' or 'signup'
let pendingNewUser = null;

// ── Screen switching ─────────────
function showScreen(name) {
  ['login','otp','forgot','signup'].forEach(s => {
    const el = document.getElementById('screen-'+s);
    if(el) el.style.display = (s === name) ? '' : 'none';
  });
  clearErrors();
  if(name === 'login') {
    setTimeout(() => document.getElementById('login-email').focus(), 50);
  } else if(name === 'signup') {
    setTimeout(() => document.getElementById('signup-fname').focus(), 50);
  } else if(name === 'forgot') {
    setTimeout(() => document.getElementById('forgot-email').focus(), 50);
    document.getElementById('forgot-ok').classList.remove('show');
    document.getElementById('forgot-btn').disabled = false;
    document.getElementById('forgot-btn').textContent = 'Send Reset Link';
  }
}

function clearErrors() {
  document.querySelectorAll('.auth-err-msg').forEach(e => e.classList.remove('show'));
  document.querySelectorAll('.auth-input').forEach(e => e.classList.remove('err'));
}

// ── Toggle password visibility ───
function togglePwd(id, btn) {
  const inp = document.getElementById(id);
  if(inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
  else { inp.type = 'password'; btn.textContent = '👁'; }
}

// ── Password strength ─────────────
function checkPwdStrength(val) {
  const fill = document.getElementById('pwd-strength-fill');
  const label = document.getElementById('pwd-strength-label');
  let score = 0;
  if(val.length >= 8) score++;
  if(/[A-Z]/.test(val)) score++;
  if(/[0-9]/.test(val)) score++;
  if(/[^A-Za-z0-9]/.test(val)) score++;
  const levels = [
    {w:'0%',c:'var(--red)',t:''},
    {w:'25%',c:'var(--red-light)',t:'Weak'},
    {w:'50%',c:'var(--amber-light)',t:'Fair'},
    {w:'75%',c:'var(--accent-light)',t:'Good'},
    {w:'100%',c:'var(--green-light)',t:'Strong ✓'},
  ];
  const lv = levels[score];
  fill.style.width = lv.w;
  fill.style.background = lv.c;
  label.style.color = lv.c;
  label.textContent = lv.t;
}

// ── Generate OTP (simulated backend) ─
function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function startOtpTimer(seconds = 60) {
  clearInterval(otpTimerInterval);
  document.getElementById('resend-btn').style.display = 'none';
  const timerEl = document.getElementById('otp-timer-txt');
  let remaining = seconds;
  timerEl.textContent = `(${remaining}s)`;
  otpTimerInterval = setInterval(() => {
    remaining--;
    if(remaining <= 0) {
      clearInterval(otpTimerInterval);
      timerEl.textContent = '';
      document.getElementById('resend-btn').style.display = 'inline';
    } else {
      timerEl.textContent = `(${remaining}s)`;
    }
  }, 1000);
}

function resendOtp() {
  pendingOtp = generateOtp();
  document.getElementById('otp-hint-display').textContent = 'Your OTP: ' + pendingOtp;
  document.getElementById('otp-err').classList.remove('show');
  document.getElementById('otp-ok').classList.remove('show');
  // Clear boxes
  for(let i=0;i<6;i++) document.getElementById('otp'+i).value = '';
  document.getElementById('otp0').focus();
  startOtpTimer(60);
  toast('New OTP sent to your email ✓');
}

// ── Simulate backend login ─────────
function doLogin() {
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-err');
  errEl.classList.remove('show');

  if(!email || !password) {
    errEl.textContent = 'Please fill in all fields.';
    errEl.classList.add('show');
    return;
  }

  const btn = document.getElementById('login-btn');
  btn.disabled = true; btn.textContent = 'Signing in…';

  // Simulate network delay (backend call)
  setTimeout(() => {
    const user = AUTH_DB.users.find(u => u.email === email && u.password === password);
    btn.disabled = false; btn.textContent = 'Sign In';
    if(!user) {
      errEl.textContent = 'Invalid email or password. Please try again.';
      errEl.classList.add('show');
      document.getElementById('login-password').classList.add('err');
      return;
    }
    // Success → generate OTP
    currentUser = user;
    otpFor = 'login';
    pendingOtp = generateOtp();
    document.getElementById('otp-subtitle').textContent =
      `A 6-digit code has been sent to ${email}. Enter it below to continue.`;
    document.getElementById('otp-hint-display').textContent = 'Your OTP: ' + pendingOtp;
    showScreen('otp');
    setupOtpBoxes();
    startOtpTimer(60);
    document.getElementById('otp0').focus();
  }, 700);
}

// ── Simulated backend forgot password ─
function doForgot() {
  const email = document.getElementById('forgot-email').value.trim().toLowerCase();
  const errEl = document.getElementById('forgot-err');
  const okEl = document.getElementById('forgot-ok');
  errEl.classList.remove('show'); okEl.classList.remove('show');

  if(!email) { errEl.textContent='Please enter your email.'; errEl.classList.add('show'); return; }

  const btn = document.getElementById('forgot-btn');
  btn.disabled = true; btn.textContent = 'Sending…';

  setTimeout(() => {
    const user = AUTH_DB.users.find(u => u.email === email);
    if(!user) {
      errEl.textContent = 'No account found with this email.';
      errEl.classList.add('show');
      btn.disabled = false; btn.textContent = 'Send Reset Link';
    } else {
      okEl.classList.add('show');
      btn.textContent = '✓ Sent';
    }
  }, 800);
}

// ── Simulated backend signup ───────
function doSignup() {
  const fname = document.getElementById('signup-fname').value.trim();
  const lname = document.getElementById('signup-lname').value.trim();
  const email = document.getElementById('signup-email').value.trim().toLowerCase();
  const password = document.getElementById('signup-password').value;
  const confirm = document.getElementById('signup-confirm').value;
  const errEl = document.getElementById('signup-err');
  errEl.classList.remove('show');

  if(!fname||!lname||!email||!password||!confirm) {
    errEl.textContent='All fields are required.'; errEl.classList.add('show'); return;
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errEl.textContent='Please enter a valid email.'; errEl.classList.add('show'); return;
  }
  if(password.length < 8) {
    errEl.textContent='Password must be at least 8 characters.'; errEl.classList.add('show'); return;
  }
  if(password !== confirm) {
    errEl.textContent='Passwords do not match.'; errEl.classList.add('show'); return;
  }
  if(AUTH_DB.users.find(u=>u.email===email)) {
    errEl.textContent='An account with this email already exists.'; errEl.classList.add('show'); return;
  }

  const btn = document.getElementById('signup-btn');
  btn.disabled=true; btn.textContent='Creating account…';

  setTimeout(() => {
    // Simulate backend registration
    const initials = (fname[0]+(lname[0]||'')).toUpperCase();
    pendingNewUser = { email, password, name: fname+' '+lname, role:'staff', initials };
    otpFor = 'signup';
    pendingOtp = generateOtp();
    document.getElementById('otp-subtitle').textContent =
      `Welcome, ${fname}! A verification code has been sent to ${email}.`;
    document.getElementById('otp-hint-display').textContent = 'Your OTP: ' + pendingOtp;
    btn.disabled=false; btn.textContent='Create Account & Verify';
    showScreen('otp');
    setupOtpBoxes();
    startOtpTimer(60);
    document.getElementById('otp0').focus();
  }, 900);
}

// ── OTP Box keyboard handling ──────
function setupOtpBoxes() {
  for(let i=0;i<6;i++){
    const box = document.getElementById('otp'+i);
    box.value='';
    box.oninput = function(){
      this.value = this.value.replace(/[^0-9]/g,'').slice(-1);
      if(this.value && i<5) document.getElementById('otp'+(i+1)).focus();
    };
    box.onkeydown = function(e){
      if(e.key==='Backspace'&&!this.value&&i>0) document.getElementById('otp'+(i-1)).focus();
      if(e.key==='Enter') verifyOtp();
      if(e.key==='ArrowLeft'&&i>0) document.getElementById('otp'+(i-1)).focus();
      if(e.key==='ArrowRight'&&i<5) document.getElementById('otp'+(i+1)).focus();
    };
    box.onpaste = function(e){
      const pasted=(e.clipboardData||window.clipboardData).getData('text').replace(/[^0-9]/g,'');
      if(pasted.length===6){
        for(let j=0;j<6;j++) document.getElementById('otp'+j).value=pasted[j]||'';
        document.getElementById('otp5').focus();
        e.preventDefault();
      }
    };
  }
  document.getElementById('otp-err').classList.remove('show');
  document.getElementById('otp-ok').classList.remove('show');
}

function verifyOtp() {
  const entered = Array.from({length:6},(_,i)=>document.getElementById('otp'+i).value).join('');
  const errEl = document.getElementById('otp-err');
  const okEl = document.getElementById('otp-ok');
  errEl.classList.remove('show'); okEl.classList.remove('show');

  if(entered.length < 6) {
    errEl.textContent='Please enter all 6 digits.'; errEl.classList.add('show'); return;
  }

  const btn = document.getElementById('otp-btn');
  btn.disabled=true; btn.textContent='Verifying…';

  // Simulate backend verification
  setTimeout(() => {
    if(entered !== pendingOtp) {
      errEl.textContent='Incorrect code. Please try again.'; errEl.classList.add('show');
      btn.disabled=false; btn.textContent='Verify & Continue';
      // Shake the boxes
      document.getElementById('otp-boxes').style.animation='none';
      setTimeout(()=>document.getElementById('otp-boxes').style.animation='authShake .4s ease',10);
      return;
    }
    okEl.classList.add('show');
    btn.textContent='✓ Verified!';
    clearInterval(otpTimerInterval);

    // Commit new user if signup flow
    if(otpFor==='signup' && pendingNewUser) {
      AUTH_DB.users.push(pendingNewUser);
      currentUser = pendingNewUser;
      pendingNewUser = null;
    }

    // Update sidebar user info
    document.querySelector('.avatar').textContent = currentUser.initials;
    document.querySelector('.uname').textContent = currentUser.name;
    document.querySelector('.urole').textContent = currentUser.role;

    setTimeout(() => {
      document.getElementById('auth-overlay').classList.add('hidden');
      toast('Welcome, '+currentUser.name+' ✓');
      navigate('dashboard');
    }, 800);
  }, 600);
}

// Shake animation for wrong OTP
const shakeStyle = document.createElement('style');
shakeStyle.textContent=`@keyframes authShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}`;
document.head.appendChild(shakeStyle);

// ── Logout ────────────────────────
function doLogout() {
  currentUser = null;
  pendingOtp = null;
  clearInterval(otpTimerInterval);
  document.getElementById('login-email').value='';
  document.getElementById('login-password').value='';
  document.getElementById('login-err').classList.remove('show');
  showScreen('login');
  document.getElementById('auth-overlay').classList.remove('hidden');
}

// ── Show auth overlay on load ──────
document.getElementById('auth-overlay').classList.remove('hidden');

// ==============================
// INIT
// ==============================
navigate('dashboard');