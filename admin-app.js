// ── CONFIGURAÇÃO DE DESENVOLVIMENTO ───────────────────────────────────────
const MODO_DEV = true; // Altere para false ao publicar com o Firebase configurado

// TODO: preencher com as credenciais do Firebase deste projeto
const firebaseConfig = {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
};

let db = null;
let auth = null;

if (!MODO_DEV && firebaseConfig.apiKey) {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    auth = firebase.auth();
    auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
}

// ── LOGIN ──────────────────────────────────────────────────────────────────
function fazerLogin() {
    if (!auth) return;
    const email = document.getElementById("email-input").value.trim();
    const senha = document.getElementById("senha-input").value;
    const err = document.getElementById("login-error");
    err.style.display = "none";
    auth.signInWithEmailAndPassword(email, senha).catch(() => {
        err.style.display = "block";
    });
}

function fazerLogout() {
    if (MODO_DEV || !auth) return;
    auth.signOut();
}

if (MODO_DEV) {
    const loginScreen = document.getElementById("login-screen");
    if (loginScreen) loginScreen.style.display = "none";
    document.getElementById("app").style.display = "block";
} else if (auth) {
    const senhaInput = document.getElementById("senha-input");
    const emailInput = document.getElementById("email-input");
    if (senhaInput) senhaInput.addEventListener("keydown", e => { if (e.key === "Enter") fazerLogin(); });
    if (emailInput) emailInput.addEventListener("keydown", e => { if (e.key === "Enter") fazerLogin(); });

    auth.onAuthStateChanged(user => {
        if (user) {
            document.getElementById("login-screen").style.display = "none";
            document.getElementById("app").style.display = "block";
            inicializar();
        } else {
            document.getElementById("login-screen").style.display = "flex";
            document.getElementById("app").style.display = "none";
        }
    });
}

// ── ESTADO ────────────────────────────────────────────────────────────────
let todosProdutos = [];
let todasCategorias = [];
let todosCupons = [];
let _arquivoSelecionado = null;
let _bannerArquivoSelecionado = null;

// ── INIT ──────────────────────────────────────────────────────────────────
async function inicializar() {
    if (!db) return;
    await Promise.all([
        carregarCategorias(),
        carregarProdutos(),
        carregarCupons(),
        carregarConfiguracoes(),
        carregarVendasHoje()
    ]);
}

// ── TABS ──────────────────────────────────────────────────────────────────
function mudarTab(tab, btn) {
    document.querySelectorAll(".side-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + tab).classList.add("active");
    if (tab === "pdv") renderPdvGrid();
    if (tab === "relatorio") {
        const mesInput = document.getElementById("relatorio-mes");
        if (!mesInput.value) mesInput.value = mesAtualStr();
        carregarRelatorio();
    }
}

function mesAtualStr() {
    const hoje = new Date();
    return hoje.getFullYear() + "-" + String(hoje.getMonth() + 1).padStart(2, "0");
}

// ── PRODUTOS ──────────────────────────────────────────────────────────────
async function carregarProdutos() {
    if (!db) return;
    try {
        const snap = await db.collection("produtos").orderBy("id").get();
        todosProdutos = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
        atualizarStats();
        filtrar();
        popularSelectCategorias();
        renderPdvGrid();
    } catch (e) {
        toast("Erro ao carregar produtos: " + e.message, "err");
    }
}

function atualizarStats() {
    document.getElementById("stat-total").textContent = todosProdutos.length;
    document.getElementById("stat-ativos").textContent = todosProdutos.filter(p => p.ativo !== false).length;
    document.getElementById("stat-destaque").textContent = todosProdutos.filter(p => p.destaque).length;
    document.getElementById("stat-cats").textContent = todasCategorias.length;
    document.getElementById("topbar-count").textContent = `${todosProdutos.length} produtos`;
}

function filtrar() {
    const busca = (document.getElementById("busca-input").value || "").toLowerCase();
    const cat = document.getElementById("filtro-cat").value;
    const status = document.getElementById("filtro-status").value;
    let lista = [...todosProdutos];
    if (busca) lista = lista.filter(p => p.nome.toLowerCase().includes(busca) || (p.descricao || "").toLowerCase().includes(busca));
    if (cat) lista = lista.filter(p => (p.categoria || "") === cat);
    if (status === "ativo") lista = lista.filter(p => p.ativo !== false);
    if (status === "inativo") lista = lista.filter(p => p.ativo === false);
    if (status === "destaque") lista = lista.filter(p => p.destaque);
    mostrarTabela(lista);
}

function mostrarTabela(lista) {
    const tbody = document.getElementById("tabela-corpo");
    if (!lista.length) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-box-open"></i><p>Nenhum produto encontrado.</p></div></td></tr>`;
        return;
    }
    tbody.innerHTML = lista.map(p => `
    <tr>
      <td>${p.imagem ? `<img class="prod-img" src="${p.imagem}" alt="${p.nome}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">` : ""}
          <div class="prod-img-placeholder" ${p.imagem ? "style='display:none'" : ""}><i class="fa-solid fa-image"></i></div></td>
      <td style="color:var(--muted);font-size:.8rem">${p.id || p.docId}</td>
      <td style="max-width:220px"><strong>${p.nome}</strong>${p.descricao ? `<br><span style="color:var(--muted);font-size:.76rem">${p.descricao.substring(0, 60)}${p.descricao.length > 60 ? "…" : ""}</span>` : ""}</td>
      <td><span style="font-size:.8rem;color:var(--muted)">${p.categoria || "–"}</span></td>
      <td style="font-weight:700;color:var(--gold)">R$ ${Number(p.preco || 0).toFixed(2).replace(".", ",")}</td>
      <td>${p.ativo !== false ? '<span class="badge badge-ativo">Ativo</span>' : '<span class="badge badge-inativo">Inativo</span>'}${p.destaque ? ' <span class="badge badge-destaque">★ Destaque</span>' : ""}</td>
      <td><div class="actions-cell">
        <button class="btn btn-ghost btn-sm" onclick="abrirModalEditar('${p.docId}')"><i class="fa-solid fa-pen"></i></button>
        <button class="btn btn-danger btn-sm" onclick="confirmarExclusao('produto','${p.docId}','${p.nome.replace(/'/g, "\\'")}')"><i class="fa-solid fa-trash"></i></button>
      </div></td>
    </tr>`).join("");
}

function popularSelectCategorias() {
    const selFiltro = document.getElementById("filtro-cat");
    const selForm = document.getElementById("form-categoria");
    const cats = [...new Set([...todasCategorias.map(c => c.id), ...todosProdutos.map(p => p.categoria).filter(Boolean)])];
    selFiltro.innerHTML = `<option value="">Todas categorias</option>` + cats.map(c => {
        const nome = todasCategorias.find(x => x.id === c)?.nome || c;
        return `<option value="${c}">${nome}</option>`;
    }).join("");
    selForm.innerHTML = `<option value="">Selecione...</option>` + cats.filter(c => c !== "all").map(c => {
        const nome = todasCategorias.find(x => x.id === c)?.nome || c;
        return `<option value="${c}">${nome}</option>`;
    }).join("");
}

// ── UPLOAD DE IMAGEM ──────────────────────────────────────────────────────
function alternarAbaImagem(aba) {
    document.getElementById("img-url-area").style.display = aba === "url" ? "block" : "none";
    document.getElementById("img-upload-area").style.display = aba === "upload" ? "block" : "none";
    document.getElementById("tab-url").className = "btn btn-sm " + (aba === "url" ? "btn-primary" : "btn-ghost");
    document.getElementById("tab-upload").className = "btn btn-sm " + (aba === "upload" ? "btn-primary" : "btn-ghost");
    if (aba === "url") _arquivoSelecionado = null;
}

function resetarUpload() {
    _arquivoSelecionado = null;
    alternarAbaImagem("url");
    document.getElementById("upload-preview").style.display = "none";
    document.getElementById("upload-progress-bar").style.display = "none";
    document.getElementById("upload-progress-fill").style.width = "0%";
    document.getElementById("form-imagem-file").value = "";
    document.getElementById("upload-preview-img").src = "";
    document.getElementById("upload-filename").textContent = "";
}

document.getElementById("form-imagem-file").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    _arquivoSelecionado = file;
    document.getElementById("upload-filename").textContent = file.name;
    document.getElementById("upload-preview").style.display = "block";
    const reader = new FileReader();
    reader.onload = ev => { document.getElementById("upload-preview-img").src = ev.target.result; };
    reader.readAsDataURL(file);
});

async function fazerUploadImagem(file, maxDim) {
    const MAX_DIM = maxDim || 900;
    const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = dataUrl;
    });
    let { width, height } = img;
    if (width > MAX_DIM || height > MAX_DIM) {
        if (width > height) { height = Math.round(height * MAX_DIM / width); width = MAX_DIM; }
        else { width = Math.round(width * MAX_DIM / height); height = MAX_DIM; }
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.75);
}

// ── UPLOAD DO BANNER (CONFIGURAÇÕES) ──────────────────────────────────────
function alternarAbaImagemBanner(aba) {
    document.getElementById("config-banner-url-area").style.display = aba === "url" ? "block" : "none";
    document.getElementById("config-banner-upload-area").style.display = aba === "upload" ? "block" : "none";
    document.getElementById("config-tab-banner-url").className = "btn btn-sm " + (aba === "url" ? "btn-primary" : "btn-ghost");
    document.getElementById("config-tab-banner-upload").className = "btn btn-sm " + (aba === "upload" ? "btn-primary" : "btn-ghost");
    if (aba === "url") _bannerArquivoSelecionado = null;
}

document.getElementById("config-banner-imagem-file").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    _bannerArquivoSelecionado = file;
    document.getElementById("config-banner-upload-filename").textContent = file.name;
    document.getElementById("config-banner-upload-preview").style.display = "block";
    const reader = new FileReader();
    reader.onload = ev => { document.getElementById("config-banner-upload-preview-img").src = ev.target.result; };
    reader.readAsDataURL(file);
});

// ── CRUD PRODUTOS ─────────────────────────────────────────────────────────
function abrirModalCriar() {
    document.getElementById("modal-titulo").innerHTML = '<i class="fa-solid fa-plus"></i> Novo Produto';
    document.getElementById("form-id").value = "";
    document.getElementById("form-nome").value = "";
    document.getElementById("form-categoria").value = "";
    document.getElementById("form-preco").value = "";
    document.getElementById("form-imagem").value = "";
    document.getElementById("form-descricao").value = "";
    document.getElementById("form-ativo").checked = true;
    document.getElementById("form-destaque").checked = false;
    resetarUpload();
    abrirModal("modal-produto");
}

function abrirModalEditar(docId) {
    const p = todosProdutos.find(x => x.docId === docId);
    if (!p) return;
    document.getElementById("modal-titulo").innerHTML = '<i class="fa-solid fa-pen"></i> Editar Produto';
    document.getElementById("form-id").value = docId;
    document.getElementById("form-nome").value = p.nome || "";
    document.getElementById("form-preco").value = p.preco || "";
    document.getElementById("form-imagem").value = p.imagem || "";
    document.getElementById("form-descricao").value = p.descricao || "";
    document.getElementById("form-ativo").checked = p.ativo !== false;
    document.getElementById("form-destaque").checked = !!p.destaque;
    setTimeout(() => { document.getElementById("form-categoria").value = p.categoria || ""; }, 0);
    resetarUpload();
    abrirModal("modal-produto");
}

async function salvarProduto() {
    if (!db) { toast("Firebase não conectado (Modo Dev).", "err"); return; }
    const docId = document.getElementById("form-id").value;
    const nome = document.getElementById("form-nome").value.trim();
    const categoria = document.getElementById("form-categoria").value;
    const preco = parseFloat(document.getElementById("form-preco").value);
    const descricao = document.getElementById("form-descricao").value.trim();
    const ativo = document.getElementById("form-ativo").checked;
    const destaque = document.getElementById("form-destaque").checked;

    if (!nome || !categoria || isNaN(preco)) { toast("Preencha nome, categoria e preço.", "err"); return; }

    let imagem = document.getElementById("form-imagem").value.trim();
    if (_arquivoSelecionado) {
        try {
            imagem = await fazerUploadImagem(_arquivoSelecionado);
        } catch (e) {
            toast("Erro ao processar a imagem: " + e.message, "err");
            return;
        }
    }

    const dados = { nome, categoria, preco, imagem, descricao, ativo, destaque };
    try {
        if (docId) {
            await db.collection("produtos").doc(docId).update(dados);
            toast("Produto atualizado!", "ok");
        } else {
            const maxId = todosProdutos.length ? Math.max(...todosProdutos.map(p => Number(p.id) || 0)) : 0;
            await db.collection("produtos").doc(String(maxId + 1)).set({
                ...dados,
                id: maxId + 1,
                criadoEm: firebase.firestore.FieldValue.serverTimestamp()
            });
            toast("Produto criado!", "ok");
        }
        fecharModal("modal-produto");
        await carregarProdutos();
    } catch (e) {
        toast("Erro: " + e.message, "err");
    }
}

// ── CATEGORIAS ────────────────────────────────────────────────────────────
async function carregarCategorias() {
    if (!db) return;
    try {
        const snap = await db.collection("categorias").get();
        todasCategorias = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
        renderizarCategorias();
    } catch (e) {
        toast("Erro ao carregar categorias: " + e.message, "err");
    }
}

function renderizarCategorias() {
    const grid = document.getElementById("cat-grid");
    if (!todasCategorias.length) {
        grid.innerHTML = `<div class="empty-state"><i class="fa-solid fa-tags"></i><p>Nenhuma categoria cadastrada.</p></div>`;
        return;
    }
    grid.innerHTML = todasCategorias.map(c => `
    <div class="cat-card">
      <div class="cat-card-left">
        <div class="cat-icon"><i class="fa-solid ${c.icone || "fa-tag"}"></i></div>
        <div><div class="cat-name">${c.nome}</div><div class="cat-id">${c.id || c.docId}</div></div>
      </div>
      <div style="display:flex;gap:6px">
        <button class="btn btn-ghost btn-sm" onclick="abrirModalCategoriaEditar('${c.docId}')"><i class="fa-solid fa-pen"></i></button>
        <button class="btn btn-danger btn-sm" onclick="confirmarExclusao('categoria','${c.docId}','${(c.nome || "").replace(/'/g, "\\'")}')"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join("");
}

function slugify(texto) {
    return texto
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function abrirModalCategoria() {
    document.getElementById("cat-id-original").value = "";
    document.getElementById("cat-nome").value = "";
    document.getElementById("cat-icone").value = "";
    abrirModal("modal-categoria");
}

function abrirModalCategoriaEditar(docId) {
    const c = todasCategorias.find(x => x.docId === docId);
    if (!c) return;
    document.getElementById("cat-id-original").value = docId;
    document.getElementById("cat-nome").value = c.nome || "";
    document.getElementById("cat-icone").value = c.icone || "";
    abrirModal("modal-categoria");
}

async function salvarCategoria() {
    if (!db) { toast("Firebase não conectado (Modo Dev).", "err"); return; }
    const docIdOriginal = document.getElementById("cat-id-original").value;
    const nome = document.getElementById("cat-nome").value.trim();
    const icone = document.getElementById("cat-icone").value.trim() || "fa-tag";
    if (!nome) { toast("Preencha o nome.", "err"); return; }
    try {
        if (docIdOriginal) {
            const atual = todasCategorias.find(x => x.docId === docIdOriginal);
            const id = atual?.id || docIdOriginal;
            await db.collection("categorias").doc(docIdOriginal).update({ nome, id, icone });
        } else {
            const id = slugify(nome);
            await db.collection("categorias").doc(id).set({ nome, id, icone });
        }
        toast("Categoria salva!", "ok");
        fecharModal("modal-categoria");
        await carregarCategorias();
        popularSelectCategorias();
    } catch (e) {
        toast("Erro: " + e.message, "err");
    }
}

// ── CUPONS ────────────────────────────────────────────────────────────────
async function carregarCupons() {
    if (!db) return;
    try {
        const snap = await db.collection("cupons").get();
        todosCupons = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
        renderizarCupons();
    } catch (e) {
        toast("Erro ao carregar cupons: " + e.message, "err");
    }
}

function renderizarCupons() {
    const tbody = document.getElementById("cupons-tabela-corpo");
    if (!todosCupons.length) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-ticket"></i><p>Nenhum cupom cadastrado.</p></div></td></tr>`;
        return;
    }
    tbody.innerHTML = todosCupons.map(c => {
        const valorFmt = c.tipo === "fixo" ? `R$ ${Number(c.valor || 0).toFixed(2).replace(".", ",")}` : `${Number(c.valor || 0)}%`;
        const minimoFmt = c.valorMinimo ? `R$ ${Number(c.valorMinimo).toFixed(2).replace(".", ",")}` : "–";
        const validadeFmt = c.validade ? new Date(c.validade + "T00:00:00").toLocaleDateString("pt-BR") : "–";
        return `
    <tr>
      <td><strong>${c.codigo}</strong></td>
      <td>${c.tipo === "fixo" ? "Valor fixo" : "Percentual"}</td>
      <td style="font-weight:700;color:var(--gold)">${valorFmt}</td>
      <td>${minimoFmt}</td>
      <td>${validadeFmt}</td>
      <td>${c.ativo !== false ? '<span class="badge badge-ativo">Ativo</span>' : '<span class="badge badge-inativo">Inativo</span>'}</td>
      <td><div class="actions-cell">
        <button class="btn btn-ghost btn-sm" onclick="abrirModalCupomEditar('${c.docId}')"><i class="fa-solid fa-pen"></i></button>
        <button class="btn btn-danger btn-sm" onclick="confirmarExclusao('cupom','${c.docId}','${(c.codigo || "").replace(/'/g, "\\'")}')"><i class="fa-solid fa-trash"></i></button>
      </div></td>
    </tr>`;
    }).join("");
}

function abrirModalCupom() {
    document.getElementById("cupom-modal-titulo").innerHTML = '<i class="fa-solid fa-plus"></i> Novo Cupom';
    document.getElementById("cupom-doc-id").value = "";
    document.getElementById("cupom-codigo").value = "";
    document.getElementById("cupom-tipo").value = "percentual";
    document.getElementById("cupom-valor").value = "";
    document.getElementById("cupom-valor-minimo").value = "";
    document.getElementById("cupom-validade").value = "";
    document.getElementById("cupom-ativo").checked = true;
    abrirModal("modal-cupom");
}

function abrirModalCupomEditar(docId) {
    const c = todosCupons.find(x => x.docId === docId);
    if (!c) return;
    document.getElementById("cupom-modal-titulo").innerHTML = '<i class="fa-solid fa-pen"></i> Editar Cupom';
    document.getElementById("cupom-doc-id").value = docId;
    document.getElementById("cupom-codigo").value = c.codigo || "";
    document.getElementById("cupom-tipo").value = c.tipo || "percentual";
    document.getElementById("cupom-valor").value = c.valor ?? "";
    document.getElementById("cupom-valor-minimo").value = c.valorMinimo ?? "";
    document.getElementById("cupom-validade").value = c.validade || "";
    document.getElementById("cupom-ativo").checked = c.ativo !== false;
    abrirModal("modal-cupom");
}

async function salvarCupom() {
    if (!db) { toast("Firebase não conectado (Modo Dev).", "err"); return; }
    const docId = document.getElementById("cupom-doc-id").value;
    const codigo = document.getElementById("cupom-codigo").value.trim().toUpperCase();
    const tipo = document.getElementById("cupom-tipo").value;
    const valor = parseFloat(document.getElementById("cupom-valor").value);
    const valorMinimoRaw = document.getElementById("cupom-valor-minimo").value;
    const valorMinimo = valorMinimoRaw ? parseFloat(valorMinimoRaw) : 0;
    const validade = document.getElementById("cupom-validade").value || null;
    const ativo = document.getElementById("cupom-ativo").checked;

    if (!codigo || isNaN(valor)) { toast("Preencha código e valor.", "err"); return; }
    if (tipo === "percentual" && valor > 100) { toast("O percentual não pode ser maior que 100.", "err"); return; }

    const jaExiste = todosCupons.find(c => c.codigo === codigo && c.docId !== docId);
    if (jaExiste) { toast("Já existe um cupom com esse código.", "err"); return; }

    const dados = { codigo, tipo, valor, valorMinimo, validade, ativo };
    try {
        if (docId) {
            await db.collection("cupons").doc(docId).update(dados);
            toast("Cupom atualizado!", "ok");
        } else {
            await db.collection("cupons").add(dados);
            toast("Cupom criado!", "ok");
        }
        fecharModal("modal-cupom");
        await carregarCupons();
    } catch (e) {
        toast("Erro: " + e.message, "err");
    }
}

// ── EXCLUSÃO ──────────────────────────────────────────────────────────────
function confirmarExclusao(tipo, docId, nome) {
    document.getElementById("confirm-msg").textContent = `Excluir "${nome}"? Esta ação não pode ser desfeita.`;
    document.getElementById("confirm-ok-btn").onclick = async () => {
        if (!db) { toast("Firebase não conectado (Modo Dev).", "err"); return; }
        try {
            if (tipo === "produto") { await db.collection("produtos").doc(docId).delete(); await carregarProdutos(); }
            else if (tipo === "cupom") { await db.collection("cupons").doc(docId).delete(); await carregarCupons(); }
            else { await db.collection("categorias").doc(docId).delete(); await carregarCategorias(); popularSelectCategorias(); }
            toast("Excluído com sucesso.", "ok");
            fecharModal("confirm-modal");
        } catch (e) {
            toast("Erro: " + e.message, "err");
        }
    };
    abrirModal("confirm-modal");
}

// ── PDV ───────────────────────────────────────────────────────────────────
let pdvCarrinho = [];
let pdvCupomAplicado = null;
let vendasHoje = [];
let vendasRelatorio = [];

function renderPdvGrid() {
    const grid = document.getElementById("pdv-grid");
    const busca = (document.getElementById("pdv-busca")?.value || "").toLowerCase();
    let lista = todosProdutos.filter(p => p.ativo !== false);
    if (busca) lista = lista.filter(p => p.nome.toLowerCase().includes(busca));
    if (!lista.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-box-open"></i><p>Nenhum produto encontrado.</p></div>`;
        return;
    }
    grid.innerHTML = lista.map(p => `
    <div class="pdv-item" onclick="pdvAdicionarItem('${p.docId}')">
      ${p.imagem ? `<img src="${p.imagem}" alt="${p.nome}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">` : ""}
      <div class="pdv-item-noimg" ${p.imagem ? "style='display:none'" : ""}><i class="fa-solid fa-image"></i></div>
      <div class="pdv-item-nome">${p.nome}</div>
      <div class="pdv-item-preco">R$ ${Number(p.preco || 0).toFixed(2).replace(".", ",")}</div>
    </div>`).join("");
}

function pdvAdicionarItem(docId) {
    const p = todosProdutos.find(x => x.docId === docId);
    if (!p) return;
    const item = pdvCarrinho.find(i => i.docId === docId);
    if (item) item.qtd += 1;
    else pdvCarrinho.push({ docId, nome: p.nome, preco: Number(p.preco || 0), qtd: 1 });
    renderPdvCart();
}

function pdvAlterarQtd(docId, delta) {
    const item = pdvCarrinho.find(i => i.docId === docId);
    if (!item) return;
    item.qtd += delta;
    if (item.qtd <= 0) pdvCarrinho = pdvCarrinho.filter(i => i.docId !== docId);
    renderPdvCart();
}

function pdvRemoverItem(docId) {
    pdvCarrinho = pdvCarrinho.filter(i => i.docId !== docId);
    renderPdvCart();
}

function pdvLimparCarrinho() {
    pdvCarrinho = [];
    pdvCupomAplicado = null;
    document.getElementById("pdv-cupom-input").value = "";
    document.getElementById("pdv-desconto-manual").value = "";
    document.getElementById("pdv-cliente").value = "";
    document.getElementById("pdv-pagamento-dividir").checked = false;
    document.getElementById("pdv-valor-pagamento2").value = "";
    pdvTogglePagamentoDividido();
    renderPdvCart();
}

function pdvTogglePagamentoDividido() {
    const dividir = document.getElementById("pdv-pagamento-dividir").checked;
    document.getElementById("pdv-pagamento2-area").style.display = dividir ? "flex" : "none";
    renderPdvCart();
}

function pdvCalcularSubtotal() {
    return pdvCarrinho.reduce((s, i) => s + i.preco * i.qtd, 0);
}

function pdvCalcularDesconto(subtotal) {
    const manual = parseFloat(document.getElementById("pdv-desconto-manual").value) || 0;
    let descontoCupom = 0;
    if (pdvCupomAplicado) {
        descontoCupom = pdvCupomAplicado.tipo === "fixo"
            ? Number(pdvCupomAplicado.valor || 0)
            : subtotal * (Number(pdvCupomAplicado.valor || 0) / 100);
    }
    return Math.min(subtotal, manual + descontoCupom);
}

const PAG_LABEL = { dinheiro: "Dinheiro", pix: "Pix", debito: "Débito", credito: "Crédito" };

function pdvCalcularPagamentos(total) {
    const dividir = document.getElementById("pdv-pagamento-dividir").checked;
    const forma1 = document.getElementById("pdv-pagamento").value;
    if (!dividir) return [{ forma: forma1, valor: total }];
    const forma2 = document.getElementById("pdv-pagamento2").value;
    let valor2 = parseFloat(document.getElementById("pdv-valor-pagamento2").value) || 0;
    valor2 = Math.max(0, Math.min(valor2, total));
    const valor1 = total - valor2;
    return [{ forma: forma1, valor: valor1 }, { forma: forma2, valor: valor2 }];
}

function renderPdvCart() {
    const cont = document.getElementById("pdv-cart-items");
    if (!pdvCarrinho.length) {
        cont.innerHTML = `<div class="pdv-cart-empty">Carrinho vazio. Clique em um produto para adicionar.</div>`;
    } else {
        cont.innerHTML = pdvCarrinho.map(i => `
      <div class="pdv-cart-item">
        <div class="pdv-cart-item-info">
          <div class="pdv-cart-item-nome">${i.nome}</div>
          <div class="pdv-cart-item-preco">R$ ${i.preco.toFixed(2).replace(".", ",")} un.</div>
        </div>
        <div class="pdv-qty">
          <button class="pdv-qty-btn" onclick="pdvAlterarQtd('${i.docId}',-1)">−</button>
          <span>${i.qtd}</span>
          <button class="pdv-qty-btn" onclick="pdvAlterarQtd('${i.docId}',1)">+</button>
        </div>
        <div class="pdv-cart-item-total">R$ ${(i.preco * i.qtd).toFixed(2).replace(".", ",")}</div>
        <button class="pdv-remove-btn" onclick="pdvRemoverItem('${i.docId}')"><i class="fa-solid fa-trash"></i></button>
      </div>`).join("");
    }
    const subtotal = pdvCalcularSubtotal();
    const desconto = pdvCalcularDesconto(subtotal);
    const total = subtotal - desconto;
    document.getElementById("pdv-subtotal").textContent = "R$ " + subtotal.toFixed(2).replace(".", ",");
    document.getElementById("pdv-desconto-total").textContent = "R$ " + desconto.toFixed(2).replace(".", ",");
    document.getElementById("pdv-total").textContent = "R$ " + total.toFixed(2).replace(".", ",");

    const resumo = document.getElementById("pdv-split-resumo");
    if (document.getElementById("pdv-pagamento-dividir").checked) {
        const pags = pdvCalcularPagamentos(total);
        resumo.style.display = "flex";
        resumo.innerHTML = pags.map(p => `
      <div class="pdv-totals-row"><span>${PAG_LABEL[p.forma] || p.forma}</span><span>R$ ${p.valor.toFixed(2).replace(".", ",")}</span></div>
    `).join("");
    } else {
        resumo.style.display = "none";
        resumo.innerHTML = "";
    }
}

function pdvAplicarCupom() {
    const codigo = document.getElementById("pdv-cupom-input").value.trim().toUpperCase();
    if (!codigo) return;
    const cupom = todosCupons.find(c => c.codigo === codigo && c.ativo !== false);
    if (!cupom) { toast("Cupom inválido ou inativo.", "err"); return; }
    const subtotal = pdvCalcularSubtotal();
    if (cupom.valorMinimo && subtotal < cupom.valorMinimo) {
        toast(`Pedido mínimo para este cupom: R$ ${Number(cupom.valorMinimo).toFixed(2).replace(".", ",")}`, "err");
        return;
    }
    pdvCupomAplicado = cupom;
    toast("Cupom aplicado!", "ok");
    renderPdvCart();
}

async function pdvFinalizarVenda() {
    if (!db) { toast("Firebase não conectado (Modo Dev).", "err"); return; }
    if (!pdvCarrinho.length) { toast("Adicione ao menos um produto ao carrinho.", "err"); return; }
    const subtotal = pdvCalcularSubtotal();
    const desconto = pdvCalcularDesconto(subtotal);
    const total = subtotal - desconto;
    const pagamentos = pdvCalcularPagamentos(total);
    const cliente = document.getElementById("pdv-cliente").value.trim();

    if (pagamentos.length > 1 && (pagamentos[0].valor <= 0 || pagamentos[1].valor <= 0)) {
        toast("Informe um valor válido para a 2ª forma de pagamento (menor que o total).", "err");
        return;
    }

    const venda = {
        itens: pdvCarrinho.map(i => ({ nome: i.nome, preco: i.preco, qtd: i.qtd })),
        subtotal, desconto, total,
        pagamentos,
        pagamento: pagamentos.map(p => PAG_LABEL[p.forma] || p.forma).join(" + "),
        cliente: cliente || null,
        cupom: pdvCupomAplicado ? pdvCupomAplicado.codigo : null,
        criadoEm: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
        await db.collection("vendas").add(venda);
        toast("Venda finalizada com sucesso!", "ok");
        pdvLimparCarrinho();
        await carregarVendasHoje();
    } catch (e) {
        toast("Erro ao finalizar venda: " + e.message, "err");
    }
}

async function carregarVendasHoje() {
    if (!db) return;
    try {
        const inicioHoje = new Date();
        inicioHoje.setHours(0, 0, 0, 0);
        const snap = await db.collection("vendas")
            .where("criadoEm", ">=", inicioHoje)
            .orderBy("criadoEm", "desc")
            .get();
        vendasHoje = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
        renderVendasHoje();
    } catch (e) {
        document.getElementById("pdv-vendas-tabela").innerHTML =
            `<tr><td colspan="6"><div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>Erro ao carregar vendas: ${e.message}</p></div></td></tr>`;
    }
}

function linhaVenda(v, origem, comData) {
    const dt = v.criadoEm?.toDate ? v.criadoEm.toDate() : null;
    const hora = dt ? dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "–";
    const data = dt ? dt.toLocaleDateString("pt-BR") : "–";
    const itensResumo = (v.itens || []).map(i => `${i.qtd}x ${i.nome}`).join(", ");
    const pagamentoTexto = Array.isArray(v.pagamentos)
        ? v.pagamentos.map(p => `${PAG_LABEL[p.forma] || p.forma} (R$ ${Number(p.valor || 0).toFixed(2).replace(".", ",")})`).join(" + ")
        : (PAG_LABEL[v.pagamento] || v.pagamento || "–");
    return `
    <tr>
      ${comData ? `<td>${data}</td>` : ""}
      <td>${hora}</td>
      <td>${v.cliente || "–"}</td>
      <td style="max-width:260px"><span style="font-size:.8rem;color:var(--muted)">${itensResumo}</span></td>
      <td><span style="font-size:.8rem">${pagamentoTexto}</span></td>
      <td style="font-weight:700;color:var(--gold)">R$ ${Number(v.total || 0).toFixed(2).replace(".", ",")}</td>
      <td><button class="btn btn-danger btn-sm" onclick="confirmarExclusaoVenda('${v.docId}','${origem}')" title="Excluir venda"><i class="fa-solid fa-trash"></i></button></td>
    </tr>`;
}

function renderVendasHoje() {
    const tbody = document.getElementById("pdv-vendas-tabela");
    document.getElementById("pdv-stat-qtd").textContent = vendasHoje.length;
    document.getElementById("pdv-stat-total").textContent =
        "R$ " + vendasHoje.reduce((s, v) => s + Number(v.total || 0), 0).toFixed(2).replace(".", ",");
    if (!vendasHoje.length) {
        tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><i class="fa-solid fa-cash-register"></i><p>Nenhuma venda registrada hoje.</p></div></td></tr>`;
        return;
    }
    tbody.innerHTML = vendasHoje.map(v => linhaVenda(v, "pdv", false)).join("");
}

function confirmarExclusaoVenda(docId, origem) {
    document.getElementById("confirm-msg").textContent = "Excluir esta venda? Esta ação não pode ser desfeita.";
    document.getElementById("confirm-ok-btn").onclick = async () => {
        if (!db) { toast("Firebase não conectado (Modo Dev).", "err"); return; }
        try {
            await db.collection("vendas").doc(docId).delete();
            toast("Venda excluída.", "ok");
            fecharModal("confirm-modal");
            await Promise.all([carregarVendasHoje(), carregarRelatorio()]);
        } catch (e) {
            toast("Erro ao excluir venda: " + e.message, "err");
        }
    };
    abrirModal("confirm-modal");
}

// ── RELATÓRIO ─────────────────────────────────────────────────────────────
async function carregarRelatorio() {
    if (!db) return;
    try {
        const mesStr = document.getElementById("relatorio-mes").value || mesAtualStr();
        const [ano, mes] = mesStr.split("-").map(Number);
        const inicio = new Date(ano, mes - 1, 1, 0, 0, 0, 0);
        const fim = new Date(ano, mes, 1, 0, 0, 0, 0);
        const snap = await db.collection("vendas")
            .where("criadoEm", ">=", inicio)
            .where("criadoEm", "<", fim)
            .orderBy("criadoEm", "desc")
            .get();
        vendasRelatorio = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
        renderRelatorio();
    } catch (e) {
        document.getElementById("relatorio-tabela").innerHTML =
            `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>Erro ao carregar relatório: ${e.message}</p></div></td></tr>`;
    }
}

function renderRelatorio() {
    const totalMes = vendasRelatorio.reduce((s, v) => s + Number(v.total || 0), 0);
    document.getElementById("relatorio-stat-qtd").textContent = vendasRelatorio.length;
    document.getElementById("relatorio-stat-total").textContent = "R$ " + totalMes.toFixed(2).replace(".", ",");
    document.getElementById("relatorio-stat-ticket").textContent = "R$ " + (vendasRelatorio.length ? totalMes / vendasRelatorio.length : 0).toFixed(2).replace(".", ",");

    const tbody = document.getElementById("relatorio-tabela");
    if (!vendasRelatorio.length) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-chart-column"></i><p>Nenhuma venda encontrada neste período.</p></div></td></tr>`;
        return;
    }
    tbody.innerHTML = vendasRelatorio.map(v => linhaVenda(v, "relatorio", true)).join("");
}

// ── CONFIGURAÇÕES ─────────────────────────────────────────────────────────
const CONFIG_PADRAO = {
    nomeLoja: "RA Modas",
    whatsapp: "558182362638",
    retiradaDias: [0, 1, 2, 3, 4, 5, 6],
    retiradaHoraInicio: "08:00",
    retiradaHoraFim: "18:00",
    retiradaIntervalo: 60,
    bannerUrl: "",
    corPrimaria: "#6b1d6b",
    corSecundaria: "#18a0b8",
    corDestaque: "#18a0b8"
};

async function carregarConfiguracoes() {
    if (!db) return;
    try {
        const doc = await db.collection("configuracoes").doc("geral").get();
        const cfg = doc.exists ? { ...CONFIG_PADRAO, ...doc.data() } : CONFIG_PADRAO;
        document.getElementById("config-nome-loja").value = cfg.nomeLoja;
        document.getElementById("config-whatsapp").value = cfg.whatsapp;
        document.getElementById("config-hora-inicio").value = cfg.retiradaHoraInicio;
        document.getElementById("config-hora-fim").value = cfg.retiradaHoraFim;
        document.getElementById("config-intervalo").value = cfg.retiradaIntervalo;
        for (let i = 0; i <= 6; i++) {
            document.getElementById("config-dia-" + i).checked = cfg.retiradaDias.includes(i);
        }
        document.getElementById("config-banner-imagem").value = cfg.bannerUrl || "";
        const previewAtual = document.getElementById("config-banner-preview-atual");
        if (cfg.bannerUrl) { previewAtual.src = cfg.bannerUrl; previewAtual.style.display = "block"; }
        else { previewAtual.style.display = "none"; }
        document.getElementById("config-cor-primaria").value = cfg.corPrimaria;
        document.getElementById("config-cor-secundaria").value = cfg.corSecundaria;
        document.getElementById("config-cor-destaque").value = cfg.corDestaque;
        resetarUploadBanner();
    } catch (e) {
        toast("Erro ao carregar configurações: " + e.message, "err");
    }
}

function resetarUploadBanner() {
    _bannerArquivoSelecionado = null;
    alternarAbaImagemBanner("url");
    document.getElementById("config-banner-upload-preview").style.display = "none";
    document.getElementById("config-banner-imagem-file").value = "";
    document.getElementById("config-banner-upload-preview-img").src = "";
    document.getElementById("config-banner-upload-filename").textContent = "";
}

async function salvarConfiguracoes() {
    if (!db) { toast("Firebase não conectado (Modo Dev).", "err"); return; }
    const nomeLoja = document.getElementById("config-nome-loja").value.trim();
    const whatsapp = document.getElementById("config-whatsapp").value.trim().replace(/\D/g, "");
    const horaInicio = document.getElementById("config-hora-inicio").value;
    const horaFim = document.getElementById("config-hora-fim").value;
    const intervalo = parseInt(document.getElementById("config-intervalo").value, 10) || 60;
    const retiradaDias = [];
    for (let i = 0; i <= 6; i++) {
        if (document.getElementById("config-dia-" + i).checked) retiradaDias.push(i);
    }
    const corPrimaria = document.getElementById("config-cor-primaria").value;
    const corSecundaria = document.getElementById("config-cor-secundaria").value;
    const corDestaque = document.getElementById("config-cor-destaque").value;

    if (!nomeLoja || !whatsapp) { toast("Preencha nome da loja e WhatsApp.", "err"); return; }
    if (!horaInicio || !horaFim || horaInicio >= horaFim) { toast("Verifique o horário de início e fim da retirada.", "err"); return; }
    if (!retiradaDias.length) { toast("Selecione ao menos um dia para retirada.", "err"); return; }

    let bannerUrl = document.getElementById("config-banner-imagem").value.trim();
    if (_bannerArquivoSelecionado) {
        try {
            bannerUrl = await fazerUploadImagem(_bannerArquivoSelecionado, 1600);
        } catch (e) {
            toast("Erro ao processar o banner: " + e.message, "err");
            return;
        }
    }

    try {
        await db.collection("configuracoes").doc("geral").set({
            nomeLoja, whatsapp, retiradaDias,
            retiradaHoraInicio: horaInicio,
            retiradaHoraFim: horaFim,
            retiradaIntervalo: intervalo,
            bannerUrl, corPrimaria, corSecundaria, corDestaque
        });
        toast("Configurações salvas!", "ok");
        await carregarConfiguracoes();
    } catch (e) {
        toast("Erro: " + e.message, "err");
    }
}

// ── MODAL HELPERS ─────────────────────────────────────────────────────────
function abrirModal(id) { document.getElementById(id).classList.add("show"); }
function fecharModal(id) { document.getElementById(id).classList.remove("show"); }
document.querySelectorAll(".modal-overlay").forEach(o => {
    o.addEventListener("click", e => { if (e.target === o) fecharModal(o.id); });
});
document.addEventListener("keydown", e => {
    if (e.key === "Escape") document.querySelectorAll(".modal-overlay.show").forEach(o => fecharModal(o.id));
});

// ── TOAST ─────────────────────────────────────────────────────────────────
let _toastTimer;
function toast(msg, tipo = "ok") {
    const el = document.getElementById("toast");
    el.textContent = tipo === "ok" ? "✔ " + msg : "✘ " + msg;
    el.className = "show " + tipo;
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => el.className = "", 3200);
}

// ── AUTO-INIT ─────────────────────────────────────────────────────────────
if (!MODO_DEV && sessionStorage.getItem("admin_ok") === "1") inicializar();