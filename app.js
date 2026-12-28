const DB_KEYS = { employees: "pss_employees_v1", production: "pss_production_v1" };
let employees = load(DB_KEYS.employees, []);
let production = load(DB_KEYS.production, []);
let selectedEmployee = null;
let editingNik = null;
let html5QrCode = null;
const $ = id => document.getElementById(id);

function load(key, fallback){ try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } }
function persist(){ localStorage.setItem(DB_KEYS.employees, JSON.stringify(employees)); localStorage.setItem(DB_KEYS.production, JSON.stringify(production)); }
function esc(value){ return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function todayISO(){ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function fmtDate(v){ if(!v) return ""; const [y,m,d]=v.split("-"); return `${d}/${m}/${y}`; }
function Kaleng(v){ return Number(v||0).toLocaleString("id-ID",{minimumFractionDigits:0,maximumFractionDigits:2}); }
function toast(msg){ const t=$("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2600); }
function showPage(id){ document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===id)); document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.page===id)); if(id==="databasePage") renderProduction(); if(id==="employeesPage") renderEmployees(); }
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));

function findEmployee(raw){
  let code=String(raw||"").trim();
  const match=code.match(/(?:NIK\s*[:=-]\s*)?([A-Za-z0-9._/-]+)/i);
  if(match) code=match[1];
  const emp=employees.find(e=>e.nik.toLowerCase()===code.toLowerCase());
  if(!emp){ selectedEmployee=null; $("employeeResult").className="employee-result not-found"; $("employeeResult").textContent=`Karyawan dengan kode "${code}" tidak ditemukan. Periksa Master Karyawan.`; $("saveProductionBtn").disabled=true; $("selectedSummary").textContent="Karyawan belum terpilih."; return; }
  selectedEmployee=emp;
  $("nikInput").value=emp.nik;
  $("employeeResult").className="employee-result found";
  $("employeeResult").innerHTML=`<b>${esc(emp.name)}</b><br>NIK: ${esc(emp.nik)} · ${esc(emp.position||"Bagian belum diisi")}`;
  $("saveProductionBtn").disabled=false;
  $("selectedSummary").textContent=`Karyawan terpilih: ${emp.name} (${emp.nik})`;
  $("prodKaleng").focus();
}
$("findEmployeeBtn").addEventListener("click",()=>findEmployee($("nikInput").value));
$("nikInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();findEmployee(e.target.value);}});
$("startScanBtn").addEventListener("click",async()=>{
  if(typeof Html5Qrcode==="undefined"){toast("Library scanner gagal dimuat. Periksa koneksi internet.");return;}
  if(!window.isSecureContext && location.hostname!=="localhost"){toast("Kamera memerlukan HTTPS atau localhost.");return;}
  try{
    html5QrCode=new Html5Qrcode("reader");
    $("reader").innerHTML="";
    await html5QrCode.start({facingMode:"environment"},{fps:10,qrbox:{width:230,height:230}},decoded=>{
      findEmployee(decoded); stopScanner(); toast("QR Code berhasil dibaca.");
    },()=>{});
    $("startScanBtn").disabled=true; $("stopScanBtn").disabled=false;
  }catch(err){toast("Kamera tidak dapat dibuka. Izinkan akses kamera atau gunakan input manual.");}
});
async function stopScanner(){if(html5QrCode){try{await html5QrCode.stop();html5QrCode.clear();}catch(e){} html5QrCode=null;} $("startScanBtn").disabled=false;$("stopScanBtn").disabled=true;}
$("stopScanBtn").addEventListener("click",stopScanner);

$("productionForm").addEventListener("submit",e=>{
  e.preventDefault();
  if(!selectedEmployee){toast("Pilih karyawan terlebih dahulu.");return;}
  const qty=Number($("prodKaleng").value);
  if(!Number.isFinite(qty)||qty<=0){toast("Berat harus lebih dari 0 Kaleng.");return;}
  const row={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),date:$("prodDate").value,nik:selectedEmployee.nik,name:selectedEmployee.name,size:$("prodSize").value,qty,shift:$("prodShift").value,note:$("prodNote").value.trim(),createdAt:new Date().toISOString()};
  production.push(row);persist();renderStats();toast("Hasil produksi berhasil disimpan.");
  $("prodKaleng").value="";$("prodNote").value="";$("prodSize").value="";$("nikInput").value="";selectedEmployee=null;
  $("employeeResult").className="employee-result empty";$("employeeResult").textContent="Data tersimpan. Silakan scan karyawan berikutnya.";
  $("selectedSummary").textContent="Pilih karyawan berikutnya."; $("saveProductionBtn").disabled=true;
});
$("resetFormBtn").addEventListener("click",()=>{$("productionForm").reset();$("prodDate").value=todayISO();$("nikInput").value="";selectedEmployee=null;$("employeeResult").className="employee-result empty";$("employeeResult").textContent="Belum ada karyawan dipilih.";$("selectedSummary").textContent="Pilih karyawan terlebih dahulu sebelum menyimpan.";$("saveProductionBtn").disabled=true;});

function renderStats(){
  const today=production.filter(r=>r.date===todayISO());
  $("todayTransactions").textContent=today.length;
  $("todayKaleng").textContent=`${Kaleng(today.reduce((s,r)=>s+Number(r.qty),0))} Kaleng`;
  $("employeeCount").textContent=employees.length;
}
function renderProduction(){
  const q=$("searchProduction").value.toLowerCase(), date=$("filterDate").value;
  const rows=production.filter(r=>(!date||r.date===date)&&(!q||[r.nik,r.name,r.size].join(" ").toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));
  $("productionTableBody").innerHTML=rows.length?rows.map((r,i)=>`<tr><td>${i+1}</td><td>${fmtDate(r.date)}</td><td>${esc(r.nik)}</td><td>${esc(r.name)}</td><td>${esc(r.size)}</td><td>${Kaleng(r.qty)}</td><td>${esc(r.shift)}</td><td>${esc(r.note)}</td><td><button class="action-btn delete" data-delete-prod="${esc(r.id)}">Hapus</button></td></tr>`).join(""):`<tr><td colspan="9" style="text-align:center;color:#89958f;padding:28px">Belum ada data transaksi.</td></tr>`;
  $("productionCountLabel").textContent=`${rows.length} transaksi`;
  $("productionTotalLabel").textContent=`Total: ${Kaleng(rows.reduce((s,r)=>s+Number(r.qty),0))} Kaleng`;
}
$("productionTableBody").addEventListener("click",e=>{const id=e.target.dataset.deleteProd;if(!id)return;if(confirm("Hapus transaksi ini?")){production=production.filter(r=>r.id!==id);persist();renderProduction();renderStats();toast("Transaksi dihapus.");}});
$("searchProduction").addEventListener("input",renderProduction);$("filterDate").addEventListener("change",renderProduction);
$("clearFilterBtn").addEventListener("click",()=>{$("searchProduction").value="";$("filterDate").value="";renderProduction();});

function renderEmployees(){
 const q=$("searchEmployees").value.toLowerCase();
 const rows=employees.filter(e=>[e.nik,e.name,e.position].join(" ").toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
 $("employeeTableBody").innerHTML=rows.length?rows.map(e=>`<tr><td>${esc(e.nik)}</td><td>${esc(e.name)}</td><td>${esc(e.position||"")}</td><td><button class="action-btn" data-edit-emp="${esc(e.nik)}">Edit</button><button class="action-btn delete" data-delete-emp="${esc(e.nik)}">Hapus</button></td></tr>`).join(""):`<tr><td colspan="4" style="text-align:center;color:#89958f;padding:25px">Master karyawan masih kosong.</td></tr>`;
 renderStats();
}
$("employeeForm").addEventListener("submit",e=>{
 e.preventDefault();const nik=$("empNik").value.trim(),name=$("empName").value.trim(),position=$("empPosition").value.trim();
 if(!nik||!name)return;
 if(editingNik){const ix=employees.findIndex(x=>x.nik===editingNik);if(ix>=0){employees[ix]={nik,name,position};}editingNik=null;}
 else{if(employees.some(x=>x.nik.toLowerCase()===nik.toLowerCase())){toast("NIK sudah terdaftar.");return;}employees.push({nik,name,position});}
 persist();$("employeeForm").reset();$("empNik").disabled=false;$("employeeFormTitle").textContent="Tambah Karyawan";$("saveEmployeeBtn").textContent="Simpan Karyawan";$("cancelEditBtn").hidden=true;renderEmployees();toast("Master karyawan disimpan.");
});
$("employeeTableBody").addEventListener("click",e=>{
 const edit=e.target.dataset.editEmp,del=e.target.dataset.deleteEmp;
 if(edit){const emp=employees.find(x=>x.nik===edit);if(!emp)return;editingNik=edit;$("empNik").value=emp.nik;$("empNik").disabled=true;$("empName").value=emp.name;$("empPosition").value=emp.position||"";$("employeeFormTitle").textContent="Edit Karyawan";$("saveEmployeeBtn").textContent="Simpan Perubahan";$("cancelEditBtn").hidden=false;}
 if(del){if(confirm(`Hapus karyawan ${del}? Data produksi lama tidak ikut terhapus.`)){employees=employees.filter(x=>x.nik!==del);persist();renderEmployees();toast("Karyawan dihapus.");}}
});
$("cancelEditBtn").addEventListener("click",()=>{editingNik=null;$("employeeForm").reset();$("empNik").disabled=false;$("employeeFormTitle").textContent="Tambah Karyawan";$("saveEmployeeBtn").textContent="Simpan Karyawan";$("cancelEditBtn").hidden=true;});
$("searchEmployees").addEventListener("input",renderEmployees);

function exportXlsx(rows,filename,sheet){
 if(typeof XLSX==="undefined"){toast("Library Excel belum dimuat. Periksa koneksi internet.");return;}
 if(!rows.length){toast("Belum ada data untuk diekspor.");return;}
 const ws=XLSX.utils.json_to_sheet(rows);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,sheet);XLSX.writeFile(wb,filename);
}
$("exportProductionBtn").addEventListener("click",()=>exportXlsx(production.map(r=>({"Tanggal":r.date,"NIK":r.nik,"Nama":r.name,"Size":r.size,"Qty (Kaleng)":Number(r.qty),"Shift":r.shift,"Keterangan":r.note||""})),"Database_Hasil_Kupasan.xlsx","Produksi"));
$("exportEmployeesBtn").addEventListener("click",()=>exportXlsx(employees.map(e=>({"NIK":e.nik,"Nama":e.name,"Jabatan":e.position||""})),"Master_Karyawan.xlsx","Karyawan"));
$("importEmployeesFile").addEventListener("change",async e=>{
 const file=e.target.files[0];if(!file)return;
 if(typeof XLSX==="undefined"){toast("Library Excel belum dimuat.");return;}
 try{
  const data=await file.arrayBuffer(),wb=XLSX.read(data),sheet=wb.Sheets[wb.SheetNames[0]],rows=XLSX.utils.sheet_to_json(sheet,{defval:""});
  let added=0,updated=0;
  rows.forEach(r=>{
   const keys=Object.keys(r);const get=(names)=>{const k=keys.find(x=>names.includes(x.toLowerCase().trim()));return k?r[k]:"";};
   const nik=String(get(["nik","kode","id karyawan"])).trim(),name=String(get(["nama","nama karyawan"])).trim(),position=String(get(["jabatan","bagian","posisi"])).trim();
   if(!nik||!name)return;
   const ix=employees.findIndex(x=>x.nik.toLowerCase()===nik.toLowerCase());
   if(ix>=0){employees[ix]={nik,name,position};updated++;}else{employees.push({nik,name,position});added++;}
  });
  persist();renderEmployees();toast(`Import selesai: ${added} baru, ${updated} diperbarui.`);
 }catch(err){toast("File gagal dibaca. Pastikan format Excel benar.");}
 e.target.value="";
});

$("prodDate").value=todayISO();$("todayLabel").textContent=new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
renderStats();renderProduction();renderEmployees();
