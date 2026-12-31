const STORAGE_KEY = "employees";
const departments = ["IT", "HR", "Finance", "Marketing", "Sales"];
const designations = {
  IT:
  [
    "Software Developer",
    "Web Developer",
    "Frontend Developer",
    "Backend Developer",
    "Database Administrator"],
  HR:[
    "HR Manager",
    "HR Executive",
    "Recruiter",
    "HR Assistant"],
  Finance:[
    "Accountant",
    "Finance Manager",
    "Financial Analyst"],
  Marketing:[
    "Marketing Manager",
    "Digital Marketing Executive",
    "SEO Specialist"],
  Sales:[
    "Sales Manager",
    "Sales Executive",
    "Business Development Executive"]
};
const locations = {
  India:{
    "Andhra Pradesh":[
        "Tirupati",
        "Vijayawada",
        "Visakhapatnam"],
    "Tamil Nadu":[
        "Chennai",
        "Coimbatore",
        "Madurai"],
    "Telangana":[
        "Hyderabad",
        "Warangal"],
    "Karnataka":[
        "Bangalore",
        "Mysore",
        "Mangalore"],
    "Maharashtra":[
        "Mumbai",
        "Pune"],
    "Kerala":["Kochi",
        "Thiruvananthapuram"],
    },
  USA:{
    "California":[
        "Los Angeles",
        "San Francisco"],
    "Texas":[
        "Houston",
        "Dallas"]},
  UK:{
    "England":[
        "London",
        "Manchester"],
    "Scotland":[
        "Glasgow",
        "Edinburgh"]
}
};
const $ = id => document.getElementById(id);
const form = $("employeeForm"), dialog = $("employeeDialog"), viewDialog = $("viewDialog");
let employees = loadEmployees(), editingId = null, currentPage = 1, sortKey = "employeeId", sortDirection = 1, toastTimer;

function loadEmployees(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const existing = Array.isArray(saved) ? saved.map(item => ({...item, skills:Array.isArray(item.skills)?item.skills:[], status:item.status||"Active"})) : [];
    // Add the 25 demo records only once, while preserving Day 3 registrations.
    if (localStorage.getItem("day4DemoSeeded") !== "yes") {
      const knownIds = new Set(existing.map(item => String(item.employeeId).toLowerCase()));
      const knownEmails = new Set(existing.map(item => String(item.email).toLowerCase()));
      window.initialEmployees.forEach(item => {
        if (!knownIds.has(item.employeeId.toLowerCase()) && !knownEmails.has(item.email.toLowerCase())) {
          existing.push({...item, skills:[...item.skills]});
        }
      });
      localStorage.setItem("day4DemoSeeded", "yes");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    }
    return existing;
  } catch(error) {
    console.error("Could not read employee records", error);
    return window.initialEmployees.map(item => ({...item, skills:[...item.skills]}));
  }
}
function saveEmployees(){ 
    localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
 }
function notify(message){
    const el=$("toast"); 
    el.textContent=message;
    el.classList.add("show"); 
    clearTimeout(toastTimer); 
    toastTimer=setTimeout(()=>el.classList.remove("show"),2600);
 }
function escapeHTML(value){
     return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char])); 
    }
function updateStats(){
  $("totalEmployees").textContent=employees.length;
  $("activeEmployees").textContent=employees.filter(e=>e.status==="Active").length;
  $("inactiveEmployees").textContent=employees.filter(e=>e.status==="Inactive").length;
  $("totalDepartments").textContent=new Set(employees.map(e=>e.department)).size;
}
function populateDepartmentFilter(){
  departments.forEach(name=>{
    const option=document.createElement("option");
    option.value=name;
    option.textContent=name;
    $("departmentFilter").appendChild(option);
});
}
function getFilteredEmployees(){
  const term=$("searchInput").value.trim().toLowerCase(), dep=$("departmentFilter").value, type=$("typeFilter").value, status=$("statusFilter").value;
  return employees.filter(e=>{
    const searchable=[e.employeeId,e.fullName,e.email,e.mobile].join(" ").toLowerCase();
    return (!term||searchable.includes(term))&&(!dep||e.department===dep)&&(!type||e.employmentType===type)&&(!status||e.status===status);
  }).sort((a,b)=>String(a[sortKey]??"").localeCompare(String(b[sortKey]??""),undefined,{numeric:true})*sortDirection);
}
function renderTable(){
  updateStats();
  const filtered=getFilteredEmployees(), pageSize=Number($("pageSize").value), totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
  if(currentPage>totalPages) currentPage=totalPages;
  const start=(currentPage-1)*pageSize, shown=filtered.slice(start,start+pageSize), body=$("employeeTableBody");
  body.innerHTML="";
  shown.forEach(e=>{
    const row=document.createElement("tr");
    const initials=e.fullName.split(" ").map(w=>w[0]).slice(0,2).join("").toUpperCase();
    const isImageURL=typeof e.profilePictureName==="string" && /^https?:\/\//i.test(e.profilePictureName);
    const profile=isImageURL ? `<img class="avatar" src="${escapeHTML(e.profilePictureName)}" alt="Profile">` : `<span class="avatar">${escapeHTML(initials)}</span>`;
    row.innerHTML=`<td>${escapeHTML(e.employeeId)}</td>
    <td>${profile}</td>
    <td>${escapeHTML(e.fullName)}</td>
    <td>${escapeHTML(e.email)}</td>
    <td>${escapeHTML(e.mobile)}</td>
    <td>${escapeHTML(e.department)}</td>
    <td>${escapeHTML(e.designation)}</td>
    <td>${escapeHTML(e.employmentType)}</td>
    <td>${escapeHTML(e.joiningDate)}</td>
    <td><span class="status ${e.status}">${e.status}</span></td>
    <td>
    <div class="actions">
    <button class="action-btn" data-action="view" data-id="${escapeHTML(e.employeeId)}">View</button>
    <button class="action-btn" data-action="edit" data-id="${escapeHTML(e.employeeId)}">Edit</button>
    <button class="action-btn" data-action="toggle" data-id="${escapeHTML(e.employeeId)}">${e.status==="Active"?"Deactivate":"Activate"}</button>
    <button class="action-btn delete" data-action="delete" data-id="${escapeHTML(e.employeeId)}">Delete</button>
    </div>
    </td>`;
    body.appendChild(row);
  });
  $("emptyState").hidden=filtered.length!==0;
  $("recordCount").textContent=`${filtered.length} record${filtered.length===1?"":"s"} found`;
  $("pageInfo").textContent=filtered.length?`Showing ${start+1}–${Math.min(start+pageSize,filtered.length)} of ${filtered.length}`:"Showing 0–0 of 0";
  $("pageNumber").textContent=`${currentPage} / ${totalPages}`;
  $("prevPage").disabled=currentPage===1; $("nextPage").disabled=currentPage===totalPages;
}
function resetDependent(select, message){
    select.innerHTML=`<option value="">${message}</option>`;
}
function fillDesignations(department, selected=""){
  const select=$("designation"); 
  resetDependent(select,"Select designation");
  (designations[department]||[]).forEach(name=>{const option=new Option(name,name);
    select.add(option);});
  select.value=selected;
}
function fillStates(country, selected=""){
  const state=$("state"),city=$("city"); resetDependent(state,"Select state");resetDependent(city,"Select state first");
  Object.keys(locations[country]||{}).forEach(name=>state.add(new Option(name,name)));
  state.value=selected; fillCities(country,selected);
}
function fillCities(country,stateName,selected=""){
  const city=$("city");resetDependent(city,"Select city");
  (locations[country]?.[stateName]||[]).forEach(name=>city.add(new Option(name,name)));
  city.value=selected;
}
function clearForm(){
    form.reset();$("formError").textContent="";
    editingId=null;$("employeeId").readOnly=false;$("dialogTitle").textContent="Add Employee";
    resetDependent($("designation"),"Select department first");
    resetDependent($("state"),"Select country first");
    resetDependent($("city"),"Select state first");}
function openAdd(){
    clearForm();dialog.showModal();
}
function openEdit(id){
  const e=employees.find(item=>item.employeeId===id);
  if(!e)return;
  clearForm();editingId=id;$("dialogTitle").textContent="Edit Employee";
  [ 
    "employeeId",
    "fullName",
    "email",
    "mobile",
    "dob",
    "gender",
    "department",
    "joiningDate",
    "employmentType",
    "country",
    "profilePictureName",
    "address"].forEach(key=>$(key).value=e[key]??"");
  fillDesignations(e.department,e.designation);fillStates(e.country,e.state);fillCities(e.country,e.state,e.city);
  $("skills").value=(e.skills||[]).join(", ");$("employeeId").readOnly=true;dialog.showModal();
}
function validateAndCollect(){
  const value=id=>$(id).value.trim(),dob=value("dob"), joining=value("joiningDate"), age=dob?new Date().getFullYear()-new Date(dob+"T00:00:00").getFullYear():0;
  if(!form.reportValidity())return null;
  const birth=new Date(dob+"T00:00:00"), today=new Date();let exactAge=today.getFullYear()-birth.getFullYear();if(today.getMonth()<birth.getMonth()||(today.getMonth()===birth.getMonth()&&today.getDate()<birth.getDate()))exactAge--;
  
  if(exactAge<18){
    $("formError").textContent="Employee must be at least 18 years old.";return null;
}

  if(joining<dob){
    $("formError").textContent="Date of joining cannot be earlier than date of birth.";return null;
}

  if(!/^(?:\+91[- ]?)?[6-9]\d{9}$/.test(value("mobile"))){
    $("formError").textContent="Enter a valid  mobile number.";return null;
}

  const skills=value("skills").split(",").map(s=>s.trim()).filter(Boolean);if(!skills.length){$("formError").textContent="Enter at least one technical skill.";return null;}
  const duplicate=employees.find(e=>e.employeeId.toLowerCase()!==String(editingId||"").toLowerCase()&&(e.employeeId.toLowerCase()===value("employeeId").toLowerCase()||e.email.toLowerCase()===value("email").toLowerCase()));
  if(duplicate){
    $("formError").textContent=duplicate.employeeId.toLowerCase()===value("employeeId").toLowerCase()?"Employee ID already exists.":"Email address already exists.";
    return null;
}
  return {
    employeeId:value("employeeId"),
    fullName:value("fullName"),
    email:value("email"),
    mobile:value("mobile"),
    dob,gender:value("gender"),
    department:value("department"),
    designation:value("designation"),
    joiningDate:joining,
    employmentType:value("employmentType"),
    country:value("country"),
    state:value("state"),
    city:value("city"),
    profilePictureName:value("profilePictureName"),
    skills,address:value("address"),status:editingId?(employees.find(e=>e.employeeId===editingId)?.status||"Active"):"Active"};
}
function showView(id){
  const e=employees.find(item=>item.employeeId===id);if(!e)return;
  const fields=[
    ["Employee ID",e.employeeId],
    ["Full Name",e.fullName],
    ["Email",e.email],
    ["Mobile",e.mobile],
    ["Date of Birth",e.dob],
    ["Gender",e.gender],
    ["Department",e.department],
    ["Designation",e.designation],
    ["Date of Joining",e.joiningDate],
    ["Employment Type",e.employmentType],
    ["Skills",(e.skills||[]).join(", ")],["Address",e.address],
    ["Country",e.country],
    ["State",e.state],
    ["City",e.city],
    ["Status",e.status],
    ["Profile Picture",
        e.profilePictureName||"Not provided"]];
  $("viewContent").innerHTML=fields.map(([k,v])=>`<div class="detail"><b>${escapeHTML(k)}</b>${escapeHTML(v||"—")}</div>`).join("");viewDialog.showModal();
}
function exportCSV(){
  const rows=getFilteredEmployees();if(!rows.length){
    notify("No records available to export.");
    return;
}
  const columns=["employeeId","fullName","email","mobile","department","designation","employmentType","joiningDate","status"];
  const csv=[columns.join(","),...rows.map(e=>columns.map(k=>`"${String(e[k]??"").replace(/"/g,'""')}"`).join(","))].join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="filtered-employees.csv";a.click();URL.revokeObjectURL(url);notify("Filtered employee CSV exported.");
}
$("addEmployeeBtn").addEventListener("click",openAdd);
$("closeDialog").addEventListener("click",()=>dialog.close());$("cancelDialog").addEventListener("click",()=>dialog.close());
$("closeView").addEventListener("click",()=>viewDialog.close());
$("department").addEventListener("change",e=>fillDesignations(e.target.value));
$("country").addEventListener("change",e=>fillStates(e.target.value));
$("state").addEventListener("change",e=>fillCities($("country").value,e.target.value));
form.addEventListener("submit",event=>{
  event.preventDefault();$("formError").textContent="";
  const record=validateAndCollect();if(!record)return;
  if(editingId){const index=employees.findIndex(e=>e.employeeId===editingId);employees[index]={...employees[index],...record};notify("Employee updated successfully.");}
  else{employees.unshift(record);notify("Employee added successfully.");}
  saveEmployees();dialog.close();clearForm();currentPage=1;renderTable();
});
$("employeeTableBody").addEventListener("click",event=>{
  const button=event.target.closest("button[data-action]");if(!button)return;
  const {action,id}=button.dataset,employee=employees.find(e=>e.employeeId===id);if(!employee)return;
  if(action==="view")showView(id);
  if(action==="edit")openEdit(id);
  if(action==="delete"&&confirm(`Delete employee ${employee.fullName} (${id})? This action cannot be undone.`)){employees=employees.filter(e=>e.employeeId!==id);saveEmployees();renderTable();notify("Employee deleted.");}
  if(action==="toggle"){employee.status=employee.status==="Active"?"Inactive":"Active";saveEmployees();renderTable();notify(`Employee status changed to ${employee.status}.`);}
});
["searchInput","departmentFilter","typeFilter","statusFilter"].forEach(id=>$(id).addEventListener(id==="searchInput"?"input":"change",()=>{currentPage=1;renderTable();}));
$("clearFiltersBtn").addEventListener("click",()=>{$("searchInput").value="";$("departmentFilter").value="";$("typeFilter").value="";$("statusFilter").value="";currentPage=1;renderTable();});
$("pageSize").addEventListener("change",()=>{currentPage=1;renderTable();});
$("prevPage").addEventListener("click",()=>{if(currentPage>1){currentPage--;renderTable();}});
$("nextPage").addEventListener("click",()=>{currentPage++;renderTable();});
document.querySelectorAll("th[data-sort]").forEach(th=>th.addEventListener("click",()=>{const key=th.dataset.sort;if(sortKey===key)sortDirection*=-1;else{sortKey=key;sortDirection=1;}renderTable();}));
$("exportBtn").addEventListener("click",exportCSV);
populateDepartmentFilter();renderTable();
