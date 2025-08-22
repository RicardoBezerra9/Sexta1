// Helpers
const $ = (q) => document.querySelector(q);
const $$ = (q) => document.querySelectorAll(q);

const UF_BY_CIDADE = {
  "São Paulo":"SP","Rio de Janeiro":"RJ","Belo Horizonte":"MG","Brasília":"DF","Salvador":"BA","Fortaleza":"CE",
  "Recife":"PE","Porto Alegre":"RS","Curitiba":"PR","Manaus":"AM","Belém":"PA","Goiânia":"GO","Campina Grande":"PB"
};

const CIDADES = Object.keys(UF_BY_CIDADE);

// Fill datalist
const dl = $("#listaCidades");
CIDADES.forEach(c=>{ const o=document.createElement("option"); o.value=c; dl.appendChild(o); });

// State
let selectedBrand = null;
let selectedBattery = null;
let pricing = null;
let order = {};

// Scroll to element top
function scrollToSection(id){
  const el = document.getElementById(id);
  if(!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({top:y, behavior:"smooth"});
}

// Reset
function hardReset(){
  localStorage.removeItem("draftOrder");
  selectedBrand = null;
  selectedBattery = null;
  pricing = null;
  order = {};
  $("#cidade").value = "";
  $("#marca").value = "";
  $("#modelo").value = "";
  $("#ano").value = "";
  $("#motor").value = "";
  $$(".pick").forEach(b=>b.classList.remove("selected"));
  $("#btnContinuar").disabled = true;
  $("#fluxo2").classList.add("hidden");
  $("#fluxo3").classList.add("hidden");
  scrollToSection("fluxo1");
}
$("#btnReset").addEventListener("click", hardReset);

// Load DB
let DB = null;
async function loadDB(){
  const res = await fetch("db.json");
  DB = await res.json();
}
loadDB();

// Buscar
$("#btnBuscar").addEventListener("click", () => {
  const cidade = $("#cidade").value.trim();
  const marca = $("#marca").value.trim();
  const modelo = $("#modelo").value.trim();
  const ano = $("#ano").value.trim();
  const motor = $("#motor").value.trim();
  if(!cidade||!marca||!modelo||!ano){ alert("Preencha cidade, marca, modelo e ano."); return; }

  order.cidade = cidade;
  order.uf = UF_BY_CIDADE[cidade] || "PB";
  order.veiculo = { marca, modelo, ano, motor };

  // Try to find a row in DB
  let row = null;
  if(DB && Array.isArray(DB)){
    // banco_completo.json is array of rows
    row = DB.find(r => (r.MARCA||"").toLowerCase()===marca.toLowerCase()
                    && (r.MODELO||"").toLowerCase()===modelo.toLowerCase()
                    && String(r.ANO||"").startsWith(String(ano)));
  } else if(DB && DB.veiculos){
    // Alternate structure
    row = DB.veiculos.find(v => v.marca.toLowerCase()===marca.toLowerCase()
                             && v.modelo.toLowerCase()===modelo.toLowerCase()
                             && String(v.ano)===String(ano));
  }

  // Fill car resumo
  $("#carResumo").textContent = `${marca} ${modelo} ${ano} ${motor?("- "+motor):""}`;

  // Set base: Moura from DB or fallback
  const mouraModel = row?.BATERIA || "M60AD SLI";
  const mouraAmp = (row?.BATERIA||"").match(/(\d{2,3})/)?.[1] || "60";
  const mouraGarantia = (row?.Garantia || "18 meses");
  const basePreco = Number(row?.PRECO) || 570;

  // Prices per your last spec:
  // Heliar: 3% menor que Moura
  // Econômica: 10% menor que Heliar
  const hel = +(basePreco * 0.97).toFixed(2);
  const eco = +(hel * 0.90).toFixed(2);

  // Variation for 90 days range:
  // Moura 2%, Heliar 3%, Econômica 1% (not showing percent, only range)
  function range(v, p){
    const min = +(v*(1-p)).toFixed(2);
    const max = +(v*(1+p)).toFixed(2);
    return [min,max];
  }

  const [mMin,mMax] = range(basePreco, 0.02);
  const [hMin,hMax] = range(hel, 0.03);
  const [eMin,eMax] = range(eco, 0.01);

  // Fill UI
  const cards = $$(".bateria");
  cards.forEach(card => {
    const brand = card.dataset.brand;
    const modeloEl = card.querySelector(".modelo");
    const ampEl = card.querySelector(".amp");
    const garEl = card.querySelector(".garantia");
    const valEl = card.querySelector(".valor");
    const parEl = card.querySelector(".parcela");
    const rminEl = card.querySelector(".rmin");
    const rmaxEl = card.querySelector(".rmax");
    if(brand==="Moura"){
      modeloEl.textContent = mouraModel;
      ampEl.textContent = `${mouraAmp} Ah`;
      garEl.textContent = mouraGarantia;
      valEl.textContent = basePreco.toFixed(2).replace(".", ",");
      parEl.textContent = (basePreco/10).toFixed(2).replace(".", ",");
      rminEl.textContent = mMin.toFixed(2).replace(".", ",");
      rmaxEl.textContent = mMax.toFixed(2).replace(".", ",");
    } else if(brand==="Heliar"){
      modeloEl.textContent = "Equivalente";
      ampEl.textContent = `${mouraAmp} Ah`;
      garEl.textContent = "18 meses"; // conforme versões validadas neste fluxo
      valEl.textContent = hel.toFixed(2).replace(".", ",");
      parEl.textContent = (hel/10).toFixed(2).replace(".", ",");
      rminEl.textContent = hMin.toFixed(2).replace(".", ",");
      rmaxEl.textContent = hMax.toFixed(2).replace(".", ",");
    } else {
      modeloEl.textContent = "Equivalente";
      ampEl.textContent = `${mouraAmp} Ah`;
      garEl.textContent = "18 meses";
      valEl.textContent = eco.toFixed(2).replace(".", ",");
      parEl.textContent = (eco/10).toFixed(2).replace(".", ",");
      rminEl.textContent = eMin.toFixed(2).replace(".", ",");
      rmaxEl.textContent = eMax.toFixed(2).replace(".", ",");
    }
  });

  $("#fluxo2").classList.remove("hidden");
  scrollToSection("fluxo2");
});

// Pick one brand only
$$(".pick").forEach(btn => {
  btn.addEventListener("click", () => {
    $$(".pick").forEach(b=>b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedBrand = btn.dataset.brand;
    // store selection summary
    const card = btn.closest(".bateria");
    selectedBattery = {
      marca: selectedBrand,
      modelo: card.querySelector(".modelo").textContent,
      amperagem: card.querySelector(".amp").textContent.replace(" Ah",""),
      garantia: card.querySelector(".garantia").textContent,
      valor: parseFloat(card.querySelector(".valor").textContent.replace(".","").replace(",", "."))
    };
    pricing = {
      total: selectedBattery.valor,
      parcela: +(selectedBattery.valor/10).toFixed(2)
    };
    $("#btnContinuar").disabled = false;
  });
});

// Continue to fluxo3
$("#btnContinuar").addEventListener("click", () => {
  if(!selectedBrand){ alert("Escolha uma bateria."); return; }
  // build hour slots every 30min from now to +6h
  const menuHora = $("#menuHora");
  menuHora.innerHTML = "";
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), Math.ceil(now.getMinutes()/30)*30, 0);
  for(let i=0;i<12;i++){
    const h = new Date(start.getTime() + i*30*60000);
    const hh = h.getHours().toString().padStart(2,"0");
    const mm = h.getMinutes().toString().padStart(2,"0");
    const b = document.createElement("button");
    b.textContent = `${hh}:${mm}`;
    b.dataset.hora = b.textContent;
    b.addEventListener("click", ()=>{
      $("#btnHora").textContent = b.textContent;
      menuHora.classList.add("hidden");
    });
    menuHora.appendChild(b);
  }
  $("#fluxo3").classList.remove("hidden");
  scrollToSection("fluxo3");
});

// Menus Dia/Hora
$("#btnDia").addEventListener("click", ()=> $("#menuDia").classList.toggle("hidden"));
$("#menuDia").querySelectorAll("button").forEach(b => b.addEventListener("click", ()=>{
  $("#btnDia").textContent = b.dataset.dia;
  $("#menuDia").classList.add("hidden");
}));
$("#btnHora").addEventListener("click", ()=> $("#menuHora").classList.toggle("hidden"));

// Pagamento chips + parcelas (Crédito)
$("#pagamento").addEventListener("click", (e)=>{
  if(e.target.classList.contains("chip")){
    $$("#pagamento .chip").forEach(c=>c.classList.remove("selected"));
    e.target.classList.add("selected");
    const modo = e.target.dataset.pag;
    const box = $("#parcelasBox");
    if(modo==="Crédito"){
      box.classList.remove("hidden");
      const sel = $("#parcelas");
      sel.innerHTML = "";
      for(let i=1;i<=10;i++){
        const op = document.createElement("option");
        op.value = i; op.text = `${i}x`;
        sel.appendChild(op);
      }
      sel.addEventListener("change", ()=>{
        const qtd = Number(sel.value);
        const v = pricing ? (pricing.total / qtd) : 0;
        $("#valorParcela").textContent = `(${qtd}x de R$ ${v.toFixed(2).replace(".",",")})`;
      });
    } else {
      box.classList.add("hidden");
      $("#valorParcela").textContent = "";
    }
  }
});

// Tipo de entrega chips
$("#tipoEntrega").addEventListener("click", (e)=>{
  if(e.target.classList.contains("chip")){
    $$("#tipoEntrega .chip").forEach(c=>c.classList.remove("selected"));
    e.target.classList.add("selected");
  }
});

// Finalizar
$("#btnFinalizar").addEventListener("click", ()=>{
  const nome = $("#nome").value.trim();
  const telefone = $("#telefone").value.trim();
  if(!selectedBattery || !nome || !telefone){ alert("Preencha Nome, Telefone e escolha uma bateria."); return; }
  const dia = $("#btnDia").textContent;
  const hora = $("#btnHora").textContent;
  const entrega = $("#tipoEntrega .chip.selected")?.dataset.tipo || "Imediata";
  const pag = $("#pagamento .chip.selected")?.dataset.pag || "Pix";
  const parcelasTxt = $("#valorParcela").textContent || "";

  // Order number UF+6
  const uf = order.uf || "PB";
  const ns = Math.floor(100000 + Math.random()*900000);
  const pedido = `${uf}${ns}`;

  // Brand-specific greeting
  let parabens = "";
  if(selectedBattery.marca==="Moura"){
    parabens = `Parabéns ${nome}, a Moura é qualidade e confiança no mercado brasileiro.`;
  } else if(selectedBattery.marca==="Heliar"){
    parabens = `Parabéns ${nome}, você fez uma ótima compra. A Heliar está presente no Brasil há mais de 90 anos.`;
  } else {
    parabens = `Parabéns ${nome}, uma boa economia em um ótimo momento.`;
  }

  // WhatsApp message (no histórico de preço)
  const linhas = [
    `${parabens}`,
    `Pedido: ${pedido}`,
    `Cidade: ${order.cidade} (${uf})`,
    `Entrega: ${entrega}`,
    entrega==="Agendada" ? `Dia: ${dia}` : `Dia: ${dia}`,
    `Hora: ${hora}`,
    `Cliente: ${nome}`,
    `Telefone: ${telefone}`,
    $("#email").value ? `Email: ${$("#email").value}` : null,
    `Endereço: ${$("#endereco").value}`,
    $("#complemento").value ? `Complemento: ${$("#complemento").value}` : null,
    `Bateria escolhida:`,
    `- Marca: ${selectedBattery.marca}`,
    `- Modelo: ${selectedBattery.modelo}`,
    `- Amperagem: ${selectedBattery.amperagem}`,
    `- Garantia: ${selectedBattery.garantia}`,
    parcelasTxt ? `Parcelas: ${parcelasTxt}` : null,
    `Forma de pagamento: ${pag} (Pagamento apenas na entrega)`,
    ``,
    `Estamos felizes em te entregar a melhor solução neste momento que quer muita confiança. @bateria1`
  ].filter(Boolean);

  const texto = encodeURIComponent(linhas.join("\n"));
  const numeroLoja = "5583999999999"; // ajuste aqui
  const url = `https://wa.me/${numeroLoja}?text=${texto}`;

  // Save to localStorage basic info for dashboard
  const pedidos = JSON.parse(localStorage.getItem("pedidos")||"[]");
  pedidos.push({
    pedido, data: new Date().toISOString(),
    cliente: {nome, telefone, email: $("#email").value},
    cidade: order.cidade, uf,
    veiculo: order.veiculo,
    entrega: {tipo: entrega, dia, hora},
    pagamento: {modo: pag, parcelas: parcelasTxt},
    bateria: selectedBattery
  });
  localStorage.setItem("pedidos", JSON.stringify(pedidos));

  window.location.href = url;
});

// Top Whats button opens chat
$("#btnTopWhats").addEventListener("click", ()=>{
  window.open("https://wa.me/5583999999999","_blank");
});
