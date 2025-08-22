const $ = (q)=>document.querySelector(q);
const tbody = document.querySelector("#tbl tbody");

function load(){
  const pedidos = JSON.parse(localStorage.getItem("pedidos")||"[]");
  tbody.innerHTML = "";
  for(const p of pedidos){
    const tr = document.createElement("tr");
    const veic = `${p.veiculo?.marca||""} ${p.veiculo?.modelo||""} ${p.veiculo?.ano||""}`.trim();
    const entr = `${p.entrega?.tipo||""} ${p.entrega?.dia||""} ${p.entrega?.hora||""}`.trim();
    const pag = `${p.pagamento?.modo||""} ${p.pagamento?.parcelas||""}`.trim();
    const bat = `${p.bateria?.marca||""} ${p.bateria?.modelo||""} ${p.bateria?.amperagem||""}`.trim();
    tr.innerHTML = `<td>${p.pedido}</td><td>${new Date(p.data).toLocaleString()}</td>
                    <td>${p.cliente?.nome||""}<br/><small>${p.cliente?.telefone||""}</small></td>
                    <td>${p.cidade||""}/${p.uf||""}</td><td>${veic}</td>
                    <td>${entr}</td><td>${pag}</td><td>${bat}</td>`;
    tbody.appendChild(tr);
  }
}
$("#btnClear").addEventListener("click", ()=>{
  if(confirm("Limpar todos os pedidos (apenas local)?")){
    localStorage.removeItem("pedidos");
    load();
  }
});
load();
