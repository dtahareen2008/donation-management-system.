const SUPABASE_URL = "https://wgfwqexovybasyzobrtb.supabase.co";
const SUPABASE_KEY = "sb_publishable_XjNE6pIcHcogamJXSOkrig_EkKbeyUf";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// These arrays hold the data we load from the database
let donors = [];
let campaigns = [];
let donations = [];

// ============================================================
// STEP 2: Switch between pages
// ============================================================
function showPage(name) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById(name).classList.add("active");
}

// Small helper so text from users can't break the page
function esc(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// ============================================================
// STEP 3: Load ALL data from Supabase, then draw the screen
// ============================================================
async function refreshAll() {
  const d = await db.from("donors").select("*").order("id");
  const c = await db.from("campaigns").select("*").order("id");
  const n = await db.from("donations").select("*").order("id", { ascending: false });

  const err = d.error || c.error || n.error;
  if (err) {
    alert("Database error: " + err.message);
    return;
  }
  donors = d.data;
  campaigns = c.data;
  donations = n.data;
  renderAll();
}

function renderAll() {
  renderDashboard();
  renderDonors();
  renderCampaigns();
  fillDropdowns();
  renderDonations();
}

// Helpers to find a name from an id, and total raised for a campaign
function donorName(id) {
  const d = donors.find(x => x.id === id);
  return d ? d.name : "Unknown";
}
function campaignName(id) {
  const c = campaigns.find(x => x.id === id);
  return c ? c.name : "Unknown";
}
function raisedFor(campaignId) {
  return donations
    .filter(x => x.campaign_id === campaignId)
    .reduce((sum, x) => sum + Number(x.amount), 0);
}

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const total = donations.reduce((sum, x) => sum + Number(x.amount), 0);
  document.getElementById("totalAmount").textContent = "₹" + total;
  document.getElementById("totalDonors").textContent = donors.length;
  document.getElementById("totalCampaigns").textContent = campaigns.length;
  document.getElementById("totalDonations").textContent = donations.length;

  let html = "";
  campaigns.forEach(c => {
    const raised = raisedFor(c.id);
    const percent = Math.min(100, Math.round((raised / c.goal) * 100));
    html += `
      <div class="progress-box">
        <b>${esc(c.name)}</b> - ₹${raised} of ₹${c.goal} (${percent}%)
        <div class="bar"><div style="width:${percent}%"></div></div>
      </div>`;
  });
  document.getElementById("progressList").innerHTML = html || "<p>No campaigns yet.</p>";
}

// ============================================================
// DONORS (Create, Read, Update, Delete + Search)
// ============================================================
async function addDonor(event) {
  event.preventDefault(); // stop the page from reloading
  const name = document.getElementById("donorName").value.trim();
  const email = document.getElementById("donorEmail").value.trim();
  const phone = document.getElementById("donorPhone").value.trim();

  // Validation
  if (name === "") return alert("Please enter a name");
  if (!email.includes("@") || !email.includes(".")) return alert("Please enter a valid email");
  if (!/^[0-9]{10}$/.test(phone)) return alert("Phone must be 10 digits");

  const { error } = await db.from("donors").insert({ name, email, phone });
  if (error) return alert(error.message);

  event.target.reset();
  refreshAll();
}

function renderDonors() {
  const search = document.getElementById("donorSearch").value.toLowerCase();
  const list = donors.filter(d => d.name.toLowerCase().includes(search));

  let html = "";
  list.forEach(d => {
    html += `
      <tr>
        <td>${esc(d.name)}</td>
        <td>${esc(d.email)}</td>
        <td>${esc(d.phone)}</td>
        <td>
          <button onclick="editDonor(${d.id})">Edit</button>
          <button class="del" onclick="deleteDonor(${d.id})">Delete</button>
        </td>
      </tr>`;
  });
  document.getElementById("donorTable").innerHTML = html || "<tr><td colspan='4'>No donors found</td></tr>";
}

async function editDonor(id) {
  const d = donors.find(x => x.id === id);
  const name = prompt("Edit name:", d.name);
  if (name === null || name.trim() === "") return;
  const { error } = await db.from("donors").update({ name: name.trim() }).eq("id", id);
  if (error) return alert(error.message);
  refreshAll();
}

async function deleteDonor(id) {
  if (!confirm("Delete this donor and their donations?")) return;
  const { error } = await db.from("donors").delete().eq("id", id);
  if (error) return alert(error.message);
  refreshAll();
}

// ============================================================
// CAMPAIGNS (Create, Read, Update, Delete)
// ============================================================
async function addCampaign(event) {
  event.preventDefault();
  const name = document.getElementById("campaignName").value.trim();
  const goal = Number(document.getElementById("campaignGoal").value);

  if (name === "") return alert("Please enter a campaign name");
  if (goal <= 0) return alert("Goal must be greater than 0");

  const { error } = await db.from("campaigns").insert({ name, goal });
  if (error) return alert(error.message);

  event.target.reset();
  refreshAll();
}

function renderCampaigns() {
  let html = "";
  campaigns.forEach(c => {
    html += `
      <tr>
        <td>${esc(c.name)}</td>
        <td>₹${c.goal}</td>
        <td>₹${raisedFor(c.id)}</td>
        <td>
          <button onclick="editCampaign(${c.id})">Edit</button>
          <button class="del" onclick="deleteCampaign(${c.id})">Delete</button>
        </td>
      </tr>`;
  });
  document.getElementById("campaignTable").innerHTML = html || "<tr><td colspan='4'>No campaigns yet</td></tr>";
}

async function editCampaign(id) {
  const c = campaigns.find(x => x.id === id);
  const goal = prompt("Edit goal amount:", c.goal);
  if (goal === null || Number(goal) <= 0) return;
  const { error } = await db.from("campaigns").update({ goal: Number(goal) }).eq("id", id);
  if (error) return alert(error.message);
  refreshAll();
}

async function deleteCampaign(id) {
  if (!confirm("Delete this campaign and its donations?")) return;
  const { error } = await db.from("campaigns").delete().eq("id", id);
  if (error) return alert(error.message);
  refreshAll();
}

// ============================================================
// DONATIONS + HISTORY (with filter)
// ============================================================
function fillDropdowns() {
  let donorOptions = "<option value=''>Select donor</option>";
  donors.forEach(d => donorOptions += `<option value="${d.id}">${esc(d.name)}</option>`);
  document.getElementById("donationDonor").innerHTML = donorOptions;

  let campaignOptions = "<option value=''>Select campaign</option>";
  campaigns.forEach(c => campaignOptions += `<option value="${c.id}">${esc(c.name)}</option>`);
  document.getElementById("donationCampaign").innerHTML = campaignOptions;

  // Filter dropdown for history (keep the current choice)
  const filter = document.getElementById("filterCampaign");
  const current = filter.value;
  let filterOptions = "<option value=''>All campaigns</option>";
  campaigns.forEach(c => filterOptions += `<option value="${c.id}">${esc(c.name)}</option>`);
  filter.innerHTML = filterOptions;
  filter.value = current;
}

async function addDonation(event) {
  event.preventDefault();
  const donor_id = Number(document.getElementById("donationDonor").value);
  const campaign_id = Number(document.getElementById("donationCampaign").value);
  const amount = Number(document.getElementById("donationAmount").value);
  const donated_on = document.getElementById("donationDate").value;

  if (!donor_id) return alert("Please select a donor");
  if (!campaign_id) return alert("Please select a campaign");
  if (amount <= 0) return alert("Amount must be greater than 0");
  if (donated_on === "") return alert("Please select a date");

  const { error } = await db.from("donations").insert({ donor_id, campaign_id, amount, donated_on });
  if (error) return alert(error.message);

  event.target.reset();
  refreshAll();
}

function renderDonations() {
  const filterId = Number(document.getElementById("filterCampaign").value);
  const list = filterId ? donations.filter(x => x.campaign_id === filterId) : donations;

  let html = "";
  list.forEach(x => {
    html += `
      <tr>
        <td>${x.donated_on}</td>
        <td>${esc(donorName(x.donor_id))}</td>
        <td>${esc(campaignName(x.campaign_id))}</td>
        <td>₹${x.amount}</td>
        <td><button class="del" onclick="deleteDonation(${x.id})">Delete</button></td>
      </tr>`;
  });
  document.getElementById("donationTable").innerHTML = html || "<tr><td colspan='5'>No donations yet</td></tr>";
}

async function deleteDonation(id) {
  if (!confirm("Delete this donation?")) return;
  const { error } = await db.from("donations").delete().eq("id", id);
  if (error) return alert(error.message);
  refreshAll();
}

// ============================================================
// START: load everything when the page opens
// ============================================================
refreshAll();
