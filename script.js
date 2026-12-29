const GLOSSARIO = {
  "peciolada": "Folha que possui pecíolo (haste que liga a lâmina ao caule).",
  "séssil": "Folha sem pecíolo, inserida diretamente no caule.",
  "composta": "Folha dividida em folíolos independentes.",
  "simples": "Folha com lâmina única, não dividida em folíolos.",
  "capítulo": "Inflorescência típica das Asteraceae, como a margarida.",
  "inflorescência": "Conjunto de flores agrupadas em uma estrutura.",
  "glabro": "Superfície sem pelos.",
  "pubescente": "Superfície coberta por pelos finos."
};

const STORAGE_KEY = "chaves_botanicas";

function carregarChaves() { 
    const raw = localStorage.getItem(STORAGE_KEY); 
    return raw ? JSON.parse(raw) : null; 
}

function salvarChaves(chaves) { 
    try { 
        localStorage.setItem(STORAGE_KEY, JSON.stringify(chaves)); 
    } catch (e) { 
        alert("Erro ao salvar."); 
    } 
}

function chavesExemplo() { 
    return { 
        "exemplo": { 
            nome: "Exemplo", 
            autor: "Autor", 
            intro: "Intro", 
            dados: { 
                inicio: { 
                    pergunta: "Pergunta 1", 
                    imagem: "", 
                    opcoes: [{ texto: "Opção 1", proximo: "res_a" }, { texto: "Opção 2", proximo: "res_b" }] 
                }, 
                res_a: { resultado: true, nome_cientifico: "Espécie A", hierarquia: "", forma_vida: "", descricao: "", origem: "", endemismo: "", distribuicao: "", bibliografia: "", continuar_para: "", imagem: "" }, 
                res_b: { resultado: true, nome_cientifico: "Espécie B", hierarquia: "", forma_vida: "", descricao: "", origem: "", endemismo: "", distribuicao: "", bibliografia: "", continuar_para: "", imagem: "" } 
            } 
        } 
    }; 
}

let chaves = carregarChaves() || chavesExemplo();
salvarChaves(chaves);
let chaveAtivaId = null;
let passoAtual = "inicio";
let historico = [];
let contadorPassos = 0;
let editandoChaveId = null;
let dadosEditorTemp = null;

const telas = { 
    selecao: document.getElementById("tela-selecao"), 
    editor: document.getElementById("tela-editor"), 
    inicio: document.getElementById("tela-inicio"), 
    pergunta: document.getElementById("tela-pergunta"), 
    resultado: document.getElementById("tela-resultado") 
};
const listaChavesDiv = document.getElementById("lista-chaves");
const textoPergunta = document.getElementById("texto-pergunta");
const opcoesDiv = document.getElementById("opcoes");
const passoAtualSpan = document.getElementById("passo-atual");
const resultadoConteudo = document.getElementById("resultado-conteudo");
const imagemPergunta = document.getElementById("imagem-pergunta");
const imagemResultado = document.getElementById("imagem-resultado");
const tooltip = document.getElementById("glossario-tooltip");
const btnContinuarChave = document.getElementById("btn-continuar-chave");

function mostrarTela(nome) { 
    Object.values(telas).forEach(t => t.classList.remove("ativa")); 
    telas[nome].classList.add("ativa"); 
}

function renderizarListaChaves() { 
    listaChavesDiv.innerHTML = ""; 
    Object.entries(chaves).forEach(([id, chave]) => { 
        const div = document.createElement("div"); 
        div.className = "item-chave"; 
        div.innerHTML = `
            <div>
                <span class="nome" style="display:block;">${chave.nome}</span>
                ${chave.autor ? `<span style="font-size:0.75rem; color:#777;">${chave.autor}</span>` : ""}
            </div>
            <div class="acoes">
                <button class="btn-usar" data-id="${id}">Usar</button>
                <button class="btn-editar" data-id="${id}">Editar</button>
                <button class="btn-exportar" data-id="${id}">Exp</button>
                <button class="btn-excluir" data-id="${id}">X</button>
            </div>`; 
        listaChavesDiv.appendChild(div); 
    }); 
    
    listaChavesDiv.querySelectorAll(".btn-usar").forEach(b => b.addEventListener("click", () => iniciarIdentificacao(b.dataset.id))); 
    listaChavesDiv.querySelectorAll(".btn-editar").forEach(b => b.addEventListener("click", () => abrirEditor(b.dataset.id))); 
    listaChavesDiv.querySelectorAll(".btn-exportar").forEach(b => b.addEventListener("click", () => { 
        const blob = new Blob([JSON.stringify({ [b.dataset.id]: chaves[b.dataset.id] }, null, 2)], { type: "application/json" }); 
        const url = URL.createObjectURL(blob); 
        const a = document.createElement("a"); 
        a.href = url; a.download = `${b.dataset.id}.json`; a.click(); 
        URL.revokeObjectURL(url); 
    })); 
    listaChavesDiv.querySelectorAll(".btn-excluir").forEach(b => b.addEventListener("click", () => { 
        if (confirm("Excluir esta chave?")) { 
            delete chaves[b.dataset.id]; 
            salvarChaves(chaves); 
            renderizarListaChaves(); 
        } 
    })); 
}

function iniciarIdentificacao(id) { 
    chaveAtivaId = id; 
    historico = []; 
    contadorPassos = 0; 
    passoAtual = "inicio"; 
    document.getElementById("titulo-chave-ativa").textContent = chaves[id].nome; 
    document.getElementById("autor-chave-ativa").textContent = chaves[id].autor || ""; 
    const introDiv = document.getElementById("intro-chave-ativa"); 
    if (chaves[id].intro) { 
        introDiv.innerHTML = `<strong>Sobre este grupo:</strong><br>${chaves[id].intro}`; 
        introDiv.style.display = "block"; 
    } else { 
        introDiv.style.display = "none"; 
    } 
    mostrarTela("inicio"); 
}

function renderizarPasso() { 
    const dados = chaves[chaveAtivaId].dados; 
    const no = dados[passoAtual]; 
    if (!no) { mostrarTela("selecao"); return; } 
    if (no.resultado) { mostrarResultado(no); return; } 
    
    passoAtualSpan.textContent = `Passo ${historico.length + 1}`; 
    textoPergunta.innerHTML = aplicarGlossario(no.pergunta); 
    imagemPergunta.innerHTML = no.imagem ? `<img src="${no.imagem}" alt="Imagem">` : ""; 
    opcoesDiv.innerHTML = ""; 
    
    no.opcoes.forEach(opcao => { 
        if(!opcao.texto && !opcao.proximo) return; 
        const btn = document.createElement("button"); 
        btn.className = "opcao"; 
        btn.innerHTML = aplicarGlossario(opcao.texto); 
        btn.addEventListener("click", () => { 
            historico.push(passoAtual); 
            passoAtual = opcao.proximo; 
            renderizarPasso(); 
        }); 
        opcoesDiv.appendChild(btn); 
    }); 
}

function mostrarResultado(no) { 
    mostrarTela("resultado"); 
    imagemResultado.innerHTML = no.imagem ? `<img src="${no.imagem}" alt="Imagem">` : ""; 
    let html = `<h3 style="font-style: italic;">${no.nome_cientifico || "Sem nome"}</h3>`; 
    if (no.hierarquia) html += `<p><strong>Hierarquia Taxonômica:</strong> ${no.hierarquia}</p>`; 
    if (no.forma_vida) html += `<p><strong>Forma de Vida e Substrato:</strong> ${no.forma_vida}</p>`; 
    if (no.descricao) html += `<p><strong>Descrição:</strong> ${aplicarGlossario(no.descricao)}</p>`; 
    if (no.origem) html += `<p><strong>Origem:</strong> ${no.origem}</p>`; 
    if (no.endemismo) html += `<p><strong>Endemismo:</strong> ${no.endemismo}</p>`; 
    if (no.distribuicao) html += `<p><strong>Distribuição Geográfica:</strong> ${no.distribuicao}</p>`; 
    if (no.bibliografia) html += `<p><strong>Bibliografia:</strong> ${no.bibliografia}</p>`; 
    resultadoConteudo.innerHTML = html; 
    
    const dadosChave = chaves[chaveAtivaId].dados; 
    let idParaContinuar = no.continuar_para; 
    if (idParaContinuar && dadosChave[idParaContinuar]) { 
        btnContinuarChave.style.display = "block"; 
        btnContinuarChave.onclick = () => { 
            historico = []; 
            contadorPassos = 0; 
            passoAtual = idParaContinuar; 
            mostrarTela("pergunta"); 
            renderizarPasso(); 
        }; 
    } else { 
        btnContinuarChave.style.display = "none"; 
    } 
}

function voltar() { 
    if (historico.length > 0) { 
        passoAtual = historico.pop(); 
        contadorPassos = Math.max(0, contadorPassos - 1); 
        const dados = chaves[chaveAtivaId].dados; 
        if (dados[passoAtual] && dados[passoAtual].resultado) { 
            mostrarResultado(dados[passoAtual]); 
        } else { 
            mostrarTela("pergunta"); 
            renderizarPasso(); 
        } 
    } else { 
        contadorPassos = 0; 
        mostrarTela("inicio"); 
    } 
}

function aplicarGlossario(texto) { 
    if (!texto) return ""; 
    let r = texto; 
    Object.keys(GLOSSARIO).forEach(termo => { 
        const regex = new RegExp(`\\b(${termo})\\b`, "gi"); 
        r = r.replace(regex, `<span class="glossario-termo" data-termo="${termo}">$1</span>`); 
    }); 
    return r; 
}

document.addEventListener("mouseover", e => { 
    const el = e.target.closest(".glossario-termo"); 
    if (el) { 
        const termo = el.dataset.termo.toLowerCase(); 
        tooltip.textContent = GLOSSARIO[termo] || ""; 
        tooltip.style.display = "block"; 
        const rect = el.getBoundingClientRect(); 
        tooltip.style.left = rect.left + "px"; 
        tooltip.style.top = (rect.bottom + 6) + "px"; 
    } 
});
document.addEventListener("mouseout", e => { 
    if (e.target.closest(".glossario-termo")) tooltip.style.display = "none"; 
});

// ============ EDITOR ============
function abrirEditor(id) {
  editandoChaveId = id;
  const chave = id ? chaves[id] : { nome: "", autor: "", intro: "", dados: { inicio: { pergunta: "", imagem: "", opcoes: [{ texto: "", proximo: "" }] } } };
  document.getElementById("input-nome-chave").value = chave.nome;
  document.getElementById("input-autor-chave").value = chave.autor || "";
  document.getElementById("input-intro-chave").value = chave.intro || "";
  dadosEditorTemp = JSON.parse(JSON.stringify(chave.dados));
  
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
  document.querySelector(".tab-btn[data-target='tab-metadados']").classList.add("active");
  document.getElementById("tab-metadados").classList.add("active");

  renderizarEditor();
  mostrarTela("editor");
}

function renderizarEditor() {
  const container = document.getElementById("editor-passos");
  const scrollPos = container.scrollTop;
  container.innerHTML = "";
  const todosOsIds = Object.keys(dadosEditorTemp);
  
  Object.entries(dadosEditorTemp).forEach(([id, no]) => {
    const details = document.createElement("details");
    details.className = "passo-editor";
    details.dataset.id = id;
    
    if (no._aberto) details.setAttribute("open", "");

    let tituloResumo = no.titulo && no.titulo.trim() !== "" ? no.titulo : (id === "inicio" ? "Início (Sem título)" : "Sem título");

    if (no.resultado) {
      const opcoesContinuar = todosOsIds.map(targetId => `<option value="${targetId}">${targetId}</option>`).join("");
      details.innerHTML = `
        <summary>${tituloResumo}</summary>
        <button class="remover-passo" data-id="${id}">✕</button>
        <div class="conteudo-cartao">
            <label>Título do Bloco: <input class="edit-titulo" value="${no.titulo || ""}" placeholder="Ex: Gênero Campylopus"></label>
            <label>Nome Científico e Autor: <input class="edit-nome-cientifico" value="${no.nome_cientifico || ""}" placeholder="Ex: Campylopus savannarum"></label>
            <label>Hierarquia Taxonômica: <input class="edit-hierarquia" value="${no.hierarquia || ""}"></label>
            <label>Forma de Vida e Substrato: <input class="edit-forma-vida" value="${no.forma_vida || ""}"></label>
            <label>Descrição Livre: <textarea class="edit-descricao" rows="4">${no.descricao || ""}</textarea></label>
            <label>Origem: <input class="edit-origem" value="${no.origem || ""}"></label>
            <label>Endemismo: <input class="edit-endemismo" value="${no.endemismo || ""}"></label>
            <label>Distribuição: <input class="edit-distribuicao" value="${no.distribuicao || ""}"></label>
            <label>Bibliografia: <input class="edit-bibliografia" value="${no.bibliografia || ""}"></label>
            <div class="opcao-bloco" style="background:#fff3e0;">
                <label>Continuar a identificação para: <select class="edit-continuar-para"><option value="">-- Fim --</option>${opcoesContinuar.replace(`value="${no.continuar_para}"`, `value="${no.continuar_para}" selected`)}</select></label>
            </div>
            <div class="upload-area">
              <label>Imagem: <input type="file" class="upload-img" accept="image/*" data-id="${id}"></label>
              <div class="preview" data-id="${id}">${no.imagem ? `<img src="${no.imagem}">` : ""}</div>
              ${no.imagem ? `<button class="remover-img" data-id="${id}">Remover imagem</button>` : ""}
            </div>
        </div>
      `;
    } else {
      const opcoesSelect = todosOsIds.map(targetId => `<option value="${targetId}">${targetId}</option>`).join("");
      
      let op1HTML = `
        <div class="opcao-bloco">
            <label>Opção 1 (Texto): <textarea class="edit-op1-texto" rows="2">${no.opcoes?.[0]?.texto || ""}</textarea></label>
            <label>Opção 1 Vai para: <select class="edit-op1-prox"><option value="">-- Selecione --</option>${opcoesSelect.replace(`value="${no.opcoes?.[0]?.proximo}"`, `value="${no.opcoes?.[0]?.proximo}" selected`)}</select></label>
        </div>
      `;

      let op2HTML = "";
      if (no.opcoes && no.opcoes.length > 1) {
        op2HTML = `
        <div class="opcao-bloco">
            <button class="btn-remover-op2" style="background:none; border:none; color:#ef5350; cursor:pointer; margin-bottom:5px; font-size:0.75rem;">- Remover Opção 2</button>
            <label>Opção 2 (Texto): <textarea class="edit-op2-texto" rows="2">${no.opcoes?.[1]?.texto || ""}</textarea></label>
            <label>Opção 2 Vai para: <select class="edit-op2-prox"><option value="">-- Selecione --</option>${opcoesSelect.replace(`value="${no.opcoes?.[1]?.proximo}"`, `value="${no.opcoes?.[1]?.proximo}" selected`)}</select></label>
        </div>`;
      } else {
        op2HTML = `<button class="btn-add-op2" data-id="${id}" style="background:none; border:none; color:#43a047; cursor:pointer; font-weight:bold; font-size:0.85rem;">+ Adicionar Opção 2</button>`;
      }
      
      details.innerHTML = `
        <summary>${tituloResumo}</summary>
        <button class="remover-passo" data-id="${id}">✕</button>
        <div class="conteudo-cartao">
            <label>Título do Bloco: <input class="edit-titulo" value="${no.titulo || ""}" placeholder="Ex: Chave de Gêneros"></label>
            <label>Descrição da Chave: <textarea class="edit-pergunta" rows="3">${no.pergunta || ""}</textarea></label>
            <div class="upload-area">
              <label>Imagem: <input type="file" class="upload-img" accept="image/*" data-id="${id}"></label>
              <div class="preview" data-id="${id}">${no.imagem ? `<img src="${no.imagem}">` : ""}</div>
              ${no.imagem ? `<button class="remover-img" data-id="${id}">Remover imagem</button>` : ""}
            </div>
            <div class="opcoes-editor">${op1HTML}${op2HTML}</div>
        </div>
      `;
    }

    const inputTitulo = details.querySelector(".edit-titulo");
    if (inputTitulo) {
        inputTitulo.addEventListener("input", (e) => {
            const novoValor = e.target.value.trim();
            const summary = details.querySelector("summary");
            summary.textContent = novoValor !== "" ? novoValor : (id === "inicio" ? "Início (Sem título)" : "Sem título");
        });
    }

    details.addEventListener("toggle", () => {
        dadosEditorTemp[id]._aberto = details.open;
    });

    container.appendChild(details);
  });

  if (typeof Sortable !== 'undefined') {
      new Sortable(container, {
          animation: 150,
          ghostClass: "sortable-ghost",
          handle: "summary",
          onEnd: function (evt) {
              const novaOrdemIds = Array.from(container.children).map(child => child.dataset.id);
              const dadosReorganizados = {};
              novaOrdemIds.forEach(id => { dadosReorganizados[id] = dadosEditorTemp[id]; });
              dadosEditorTemp = dadosReorganizados;
              coletarDadosEditorNaMemoria();
          }
      });
  }

  container.scrollTop = scrollPos;

  container.querySelectorAll(".remover-passo").forEach(b => b.addEventListener("click", (e) => { e.preventDefault(); const id = b.dataset.id; if (id === "inicio") { alert("Não pode remover o início."); return; } if(confirm("Apagar este bloco?")) { delete dadosEditorTemp[id]; coletarDadosEditorNaMemoria(); renderizarEditor(); } }));
  container.querySelectorAll(".btn-add-op2").forEach(b => b.addEventListener("click", (e) => { e.preventDefault(); coletarDadosEditorNaMemoria(); dadosEditorTemp[b.dataset.id].opcoes.push({ texto: "", proximo: "" }); dadosEditorTemp[b.dataset.id]._aberto = true; renderizarEditor(); }));
  container.querySelectorAll(".btn-remover-op2").forEach(b => b.addEventListener("click", (e) => { e.preventDefault(); coletarDadosEditorNaMemoria(); const pid = b.closest(".passo-editor").dataset.id; dadosEditorTemp[pid].opcoes.pop(); dadosEditorTemp[pid]._aberto = true; renderizarEditor(); }));
  container.querySelectorAll(".upload-img").forEach(inp => inp.addEventListener("change", async ev => { const file = ev.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = e => { const img = new Image(); img.onload = () => { const canvas = document.createElement("canvas"); const max = 600; let w = img.width, h = img.height; if (w > max || h > max) { const scale = max / Math.max(w, h); w *= scale; h *= scale; } canvas.width = w; canvas.height = h; canvas.getContext("2d").drawImage(img, 0, 0, w, h); dadosEditorTemp[ev.target.dataset.id].imagem = canvas.toDataURL("image/jpeg", 0.7); dadosEditorTemp[ev.target.dataset.id]._aberto = true; coletarDadosEditorNaMemoria(); renderizarEditor(); }; img.src = e.target.result; }; reader.readAsDataURL(file); }));
  container.querySelectorAll(".remover-img").forEach(b => b.addEventListener("click", (e) => { e.preventDefault(); dadosEditorTemp[b.dataset.id].imagem = ""; dadosEditorTemp[b.dataset.id]._aberto = true; coletarDadosEditorNaMemoria(); renderizarEditor(); }));
}

function coletarDadosEditorNaMemoria() {
  document.querySelectorAll(".passo-editor").forEach(div => {
    const id = div.dataset.id;
    if (!dadosEditorTemp[id]) return;
    
    const tituloInput = div.querySelector(".edit-titulo");
    if (tituloInput) dadosEditorTemp[id].titulo = tituloInput.value.trim();

    const perguntaInput = div.querySelector(".edit-pergunta");
    if (perguntaInput) {
      dadosEditorTemp[id].pergunta = perguntaInput.value;
      const opcoes = [];
      if (div.querySelector(".edit-op1-texto")) opcoes.push({ texto: div.querySelector(".edit-op1-texto").value, proximo: div.querySelector(".edit-op1-prox").value });
      if (div.querySelector(".edit-op2-texto")) opcoes.push({ texto: div.querySelector(".edit-op2-texto").value, proximo: div.querySelector(".edit-op2-prox").value });
      dadosEditorTemp[id].opcoes = opcoes;
    } else {
      dadosEditorTemp[id].nome_cientifico = div.querySelector(".edit-nome-cientifico")?.value || "";
      dadosEditorTemp[id].hierarquia = div.querySelector(".edit-hierarquia")?.value || "";
      dadosEditorTemp[id].forma_vida = div.querySelector(".edit-forma-vida")?.value || "";
      dadosEditorTemp[id].descricao = div.querySelector(".edit-descricao")?.value || "";
      dadosEditorTemp[id].origem = div.querySelector(".edit-origem")?.value || "";
      dadosEditorTemp[id].endemismo = div.querySelector(".edit-endemismo")?.value || "";
      dadosEditorTemp[id].distribuicao = div.querySelector(".edit-distribuicao")?.value || "";
      dadosEditorTemp[id].bibliografia = div.querySelector(".edit-bibliografia")?.value || "";
      dadosEditorTemp[id].continuar_para = div.querySelector(".edit-continuar-para")?.value || "";
    }
  });
}

// EVENTOS GLOBAIS
document.getElementById("btn-nova-chave").addEventListener("click", () => abrirEditor(null));
document.getElementById("btn-cancelar-editor").addEventListener("click", () => { if(confirm("Sair do editor? As alterações não salvas serão perdidas.")) mostrarTela("selecao"); });

document.getElementById("btn-add-bloco").addEventListener("click", () => {
  coletarDadosEditorNaMemoria();
  const isResult = confirm("É um RESULTADO FINAL (táxon)?\n\nClique OK para SIM (Resultado)\nClique CANCELAR para NÃO (Passo da chave).");
  const novoId = (isResult ? "res_" : "passo_") + Date.now();
  
  if (isResult) {
      dadosEditorTemp[novoId] = { resultado: true, titulo: "", nome_cientifico: "", hierarquia: "", forma_vida: "", descricao: "", origem: "", endemismo: "", distribuicao: "", bibliografia: "", continuar_para: "", imagem: "", _aberto: true };
  } else {
      dadosEditorTemp[novoId] = { pergunta: "", titulo: "", imagem: "", opcoes: [{ texto: "", proximo: "" }], _aberto: true };
  }
  renderizarEditor();
});

document.getElementById("btn-salvar-chave").addEventListener("click", () => { 
    const nome = document.getElementById("input-nome-chave").value.trim(); 
    if (!nome) { alert("Dê um nome à chave."); return; } 
    coletarDadosEditorNaMemoria(); 
    const id = editandoChaveId || "chave_" + Date.now(); 
    chaves[id] = { nome, autor: document.getElementById("input-autor-chave").value.trim(), intro: document.getElementById("input-intro-chave").value.trim(), dados: dadosEditorTemp }; 
    salvarChaves(chaves); 
    renderizarListaChaves(); 
    mostrarTela("selecao"); 
});

document.getElementById("btn-exportar-todas").addEventListener("click", () => { 
    const blob = new Blob([JSON.stringify(chaves, null, 2)], { type: "application/json" }); 
    const url = URL.createObjectURL(blob); 
    const a = document.createElement("a"); 
    a.href = url; a.download = "todas-as-chaves.json"; a.click(); 
    URL.revokeObjectURL(url); 
});

document.getElementById("input-importar").addEventListener("change", async e => { 
    const file = e.target.files[0]; if (!file) return; 
    const reader = new FileReader(); 
    reader.onload = ev => { 
        try { 
            const importado = JSON.parse(ev.target.result); 
            let novas = 0; 
            Object.entries(importado).forEach(([id, chave]) => { chaves[id] = chave; novas++; }); 
            salvarChaves(chaves); 
            renderizarListaChaves(); 
            alert(`✅ ${novas} chave(s) importada(s)!`); 
        } catch (err) { 
            alert("Erro ao importar: JSON inválido."); 
        } 
    }; 
    reader.readAsText(file); 
    e.target.value = ""; 
});

document.getElementById("btn-iniciar").addEventListener("click", () => { mostrarTela("pergunta"); renderizarPasso(); });
document.getElementById("btn-voltar").addEventListener("click", voltar);
document.getElementById("btn-reiniciar").addEventListener("click", () => { contadorPassos = 0; mostrarTela("selecao"); });

document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.target).classList.add("active");
    });
});

renderizarListaChaves();