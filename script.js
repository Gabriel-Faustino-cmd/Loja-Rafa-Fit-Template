const CRM_STORAGE_KEY = "crm_duplo_loja_v1";

// ─── FALLBACK SEGURO CASO O CRM AINDA NÃO TENHA GRAVADO NO LOCALSTORAGE ───────
const DADOS_FALLBACK = {
    config: {
        nomeLoja: "RafaFit Moda Fitness",
        whatsapp: "558182362638",
        horaIni: "08:00",
        horaFim: "18:00"
    },
    colecoes: [
        { id: "col-1", nome: "Coleção 1", slug: "colecao-1", imagem: "./assets/blusa-feminina.jpeg", produtosIds: [1, 2] },
        { id: "col-2", nome: "Coleção 2", slug: "colecao-2", imagem: "./assets/calça-feminina.jpeg", produtosIds: [3, 4] },
        { id: "col-3", nome: "Coleção 3", slug: "colecao-3", imagem: "", produtosIds: [] },
        { id: "col-4", nome: "Coleção 4", slug: "colecao-4", imagem: "", produtosIds: [] }
    ],
    categorias: [
        { id: "blusas", nome: "Blusas", slug: "blusas" },
        { id: "calcas", nome: "Calças", slug: "calcas" },
        { id: "shorts", nome: "Shorts", slug: "shorts" },
        { id: "conjuntos", nome: "Conjuntos", slug: "conjuntos" },
        { id: "calcados", nome: "Calçados", slug: "calcados" }
    ],
    produtos: [
        { id: 1, nome: "Blusa Feminina Minimal", descricao: "Caimento leve e toque macio para treinos e dia a dia.", categoria: "blusas", colecoes: ["col-1"], preco: 89.90, estoque: 12, ativo: true, imagem: "./assets/blusa-feminina.jpeg" },
        { id: 2, nome: "Blusa Manga Fluida", descricao: "Modelagem delicada com tecido respirável.", categoria: "blusas", colecoes: ["col-1"], preco: 119.90, estoque: 8, ativo: true, imagem: "./assets/blusa-feminina2.jpeg" },
        { id: 3, nome: "Calça Alfaiataria Reta", descricao: "Cintura alta estruturada com corte versátil.", categoria: "calcas", colecoes: ["col-2"], preco: 179.90, estoque: 10, ativo: true, imagem: "./assets/calça-feminina.jpeg" },
        { id: 4, nome: "Calça Pantalona Fluida", descricao: "Movimento elegante e cintura marcada.", categoria: "calcas", colecoes: ["col-2"], preco: 189.90, estoque: 6, ativo: true, imagem: "./assets/Calça-Feminina-Pantalona.png" },
        { id: 5, nome: "Conjunto Coração", descricao: "Detalhes delicados para complementar o visual.", categoria: "conjuntos", colecoes: [], preco: 74.90, estoque: 15, ativo: true, imagem: "./assets/Conjunto.jpeg" },
        { id: 6, nome: "Short Jeans Cintura Alta", descricao: "Excelente vestibilidade e acabamento moderno.", categoria: "shorts", colecoes: [], preco: 109.90, estoque: 9, ativo: true, imagem: "./assets/Short jeans.jpeg" },
        { id: 7, nome: "Short Alfaiataria Confort", descricao: "Corte solto e tecido fresco para dias quentes.", categoria: "shorts", colecoes: [], preco: 99.90, estoque: 11, ativo: true, imagem: "./assets/short-feminino.webp" },
        { id: 8, nome: "Tênis Casual Clean", descricao: "Design minimalista com solado confortável.", categoria: "calcados", colecoes: [], preco: 219.90, estoque: 5, ativo: true, imagem: "./assets/Tênis.webp" }
    ],
    pedidos: []
};

const CUPONS_PADRAO = [
    { codigo: "BEMVINDA10", tipo: "percentual", valor: 10, valorMinimo: 0, ativo: true },
    { codigo: "RAFAFIT20", tipo: "fixo", valor: 20, valorMinimo: 150, ativo: true }
];

// ─── LEITURA E GRAVAÇÃO NO LOCALSTORAGE DO CRM ────────────────────────────────
function carregarDadosCRM() {
    try {
        const raw = localStorage.getItem(CRM_STORAGE_KEY);
        if (!raw) return structuredClone(DADOS_FALLBACK);
        const parsed = JSON.parse(raw);

        return {
            config: { ...DADOS_FALLBACK.config, ...(parsed.config || {}) },
            colecoes: Array.isArray(parsed.colecoes) && parsed.colecoes.length > 0 ? parsed.colecoes : DADOS_FALLBACK.colecoes,
            categorias: Array.isArray(parsed.categorias) && parsed.categorias.length > 0 ? parsed.categorias : DADOS_FALLBACK.categorias,
            produtos: Array.isArray(parsed.produtos) && parsed.produtos.length > 0 ? parsed.produtos : DADOS_FALLBACK.produtos,
            pedidos: Array.isArray(parsed.pedidos) ? parsed.pedidos : []
        };
    } catch (err) {
        console.warn("Falha ao ler crm_duplo_loja_v1, usando fallback:", err);
        return structuredClone(DADOS_FALLBACK);
    }
}

function registrarPedidoNoCRM(novoPedido) {
    try {
        const raw = localStorage.getItem(CRM_STORAGE_KEY);
        const dados = raw ? JSON.parse(raw) : structuredClone(DADOS_FALLBACK);
        if (!Array.isArray(dados.pedidos)) dados.pedidos = [];
        dados.pedidos.unshift(novoPedido);
        localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(dados));
    } catch (err) {
        console.warn("Não foi possível registrar o pedido no localStorage:", err);
    }
}

const normalizar = (str) =>
    String(str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

// ─── APLICAÇÃO PRINCIPAL ──────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    const dadosCRM = carregarDadosCRM();
    const configLoja = dadosCRM.config;
    const colecoes = dadosCRM.colecoes;
    const categorias = dadosCRM.categorias;
    const produtosAtivos = dadosCRM.produtos.filter((p) => p.ativo !== false);

    // Seletores de vitrine e abas
    const navLinks = document.querySelectorAll(".main-nav .nav-link");
    const secoesComAbas = document.querySelectorAll("[data-tabs]");
    const collectionsGrid = document.getElementById("collections-grid");
    const categoriesBar = document.getElementById("categories-bar");
    const productsContainer = document.getElementById("products-container");
    const catalogTitle = document.getElementById("catalog-title");
    const catalogCount = document.getElementById("catalog-count");
    const activeFilterBar = document.getElementById("active-filter-bar");
    const activeCollectionName = document.getElementById("active-collection-name");
    const clearCollectionBtn = document.getElementById("clear-collection-filter");
    const resetCollectionBtn = document.getElementById("reset-collection-btn");
    const searchInput = document.querySelector(".search-input");

    // Seletores do carrinho
    const cartIcon = document.querySelector(".cart-icon");
    const cartSidebar = document.querySelector(".cart-sidebar");
    const cartOverlay = document.querySelector(".cart-overlay");
    const closeCartBtn = document.querySelector(".close-cart-btn");
    const cartBody = document.querySelector(".cart-body");
    const cartBadge = document.querySelector(".cart-badge");
    const deliveryToggleBtns = document.querySelectorAll(".delivery-btn");
    const deliveryForm = document.getElementById("delivery-form-container");
    const pickupForm = document.getElementById("pickup-form-container");
    const trocoContainer = document.getElementById("troco-container");
    const couponInput = document.getElementById("coupon-input");
    const applyCouponBtn = document.getElementById("apply-coupon-btn");
    const couponFeedback = document.getElementById("coupon-feedback");
    const subtotalElem = document.getElementById("cart-subtotal");
    const cartDiscountElem = document.getElementById("cart-discount");
    const discountLineElem = document.querySelector(".discount-line");
    const totalElem = document.getElementById("cart-total");
    const finishOrderBtn = document.getElementById("finish-order-btn");
    const viewCartBanner = document.querySelector(".view-cart-banner");
    const bannerTotalElem = document.getElementById("banner-total");
    const viewCartBannerBtn = document.querySelector(".view-cart-banner-btn");

    // Estado da aplicação
    let abaAtual = "inicio";
    let carrinho = [];
    let tipoEntrega = "delivery";
    let appliedCoupon = null;
    let categoriaAtiva = "all";
    let colecaoAtiva = null;
    let termoBusca = "";

    const formatarMoeda = (v) =>
        Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    // ─── NAVEGAÇÃO POR ABAS ───────────────────────────────────────────────────
    const ativarAba = (aba) => {
        abaAtual = aba;

        navLinks.forEach((link) => {
            link.classList.toggle("active", link.dataset.tab === aba);
        });

        secoesComAbas.forEach((secao) => {
            const abasPermitidas = secao.dataset.tabs.split(" ");
            secao.classList.toggle("tab-hidden", !abasPermitidas.includes(aba));
        });

        document.body.classList.toggle("is-subpage", aba !== "inicio");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    document.addEventListener("click", (e) => {
        const gatilho = e.target.closest("[data-tab]");
        if (!gatilho) return;
        e.preventDefault();
        ativarAba(gatilho.dataset.tab);
    });

    // ─── CONFIGURAÇÕES DA LOJA ────────────────────────────────────────────────
    const aplicarConfig = () => {
        const nome = configLoja.nomeLoja || "RafaFit Moda Fitness";
        document.title = `${nome} — Loja Oficial`;

        const brandEl = document.querySelector(".brand-name");
        if (brandEl) brandEl.textContent = nome;

        const footerCopy = document.getElementById("footer-copy");
        if (footerCopy) {
            footerCopy.textContent = `${new Date().getFullYear()} - ${nome}. Todos os direitos reservados.`;
        }

        const pickupDateInput = document.getElementById("pickup-date");
        if (pickupDateInput) {
            pickupDateInput.min = new Date().toISOString().split("T")[0];
        }

        const pickupTimeSelect = document.getElementById("pickup-time");
        if (pickupTimeSelect) {
            const [hIni, mIni] = (configLoja.horaIni || "08:00").split(":").map(Number);
            const [hFim, mFim] = (configLoja.horaFim || "18:00").split(":").map(Number);
            const inicioMin = hIni * 60 + mIni;
            const fimMin = hFim * 60 + mFim;
            let opcoes = `<option value="" disabled selected>Selecione</option>`;
            for (let m = inicioMin; m <= fimMin; m += 60) {
                const h = String(Math.floor(m / 60)).padStart(2, "0");
                const min = String(m % 60).padStart(2, "0");
                opcoes += `<option value="${h}:${min}">${h}:${min}</option>`;
            }
            pickupTimeSelect.innerHTML = opcoes;
        }
    };

    // ─── COLEÇÕES, CATEGORIAS E PRODUTOS ──────────────────────────────────────
    const produtoPertenceAColecao = (produto, col) => {
        const idsNaColecao = Array.isArray(col.produtosIds) ? col.produtosIds.map(String) : [];
        const colecoesNoProduto = Array.isArray(produto.colecoes) ? produto.colecoes.map(normalizar) : [];

        return (
            idsNaColecao.includes(String(produto.id)) ||
            colecoesNoProduto.includes(normalizar(col.id)) ||
            colecoesNoProduto.includes(normalizar(col.slug)) ||
            colecoesNoProduto.includes(normalizar(col.nome))
        );
    };

    const renderizarColecoes = () => {
        const listaExibicao = [...colecoes];
        while (listaExibicao.length < 4) {
            const idx = listaExibicao.length + 1;
            listaExibicao.push({
                id: `slot-${idx}`,
                nome: `Coleção ${idx}`,
                slug: `colecao-${idx}`,
                produtosIds: [],
                isPlaceholder: true
            });
        }

        collectionsGrid.innerHTML = listaExibicao
            .map((col) => {
                const qtd = produtosAtivos.filter((p) => produtoPertenceAColecao(p, col)).length;
                const isActive = colecaoAtiva && String(colecaoAtiva.id) === String(col.id);
                const mediaHtml = col.imagem
                    ? `<img src="${col.imagem}" alt="${col.nome}">`
                    : `<div class="collection-placeholder">
                           <i class="fa-regular fa-images"></i>
                           <span>Espaço para capa (${col.nome})</span>
                       </div>`;

                return `
                    <button type="button" class="collection-card ${isActive ? "active" : ""}" data-collection-id="${col.id}">
                        <div class="collection-thumb">${mediaHtml}</div>
                        <div class="collection-info">
                            <h4>${col.nome}</h4>
                            <span class="collection-count">${qtd} ${qtd === 1 ? "peça" : "peças"}</span>
                        </div>
                    </button>
                `;
            })
            .join("");
    };

    const renderizarCategorias = () => {
        const botoes = categorias
            .map(
                (c) => `
                <button type="button" class="category-btn" data-category="${c.slug || c.id}">
                    ${c.nome}
                </button>
            `
            )
            .join("");

        categoriesBar.innerHTML = `
            <button type="button" class="category-btn active" data-category="all">
                <i class="fa-solid fa-border-all"></i> Todos
            </button>
            ${botoes}
        `;
    };

    const obterNomeCategoria = (valorCat) => {
        const norm = normalizar(valorCat);
        const encontrada = categorias.find(
            (c) => normalizar(c.id) === norm || normalizar(c.slug) === norm || normalizar(c.nome) === norm
        );
        return encontrada ? encontrada.nome : valorCat || "Fitness";
    };

    const renderizarProdutos = () => {
        let filtrados = [...produtosAtivos];

        if (colecaoAtiva) {
            filtrados = filtrados.filter((p) => produtoPertenceAColecao(p, colecaoAtiva));
            catalogTitle.textContent = colecaoAtiva.nome;
            activeCollectionName.textContent = colecaoAtiva.nome;
            activeFilterBar.style.display = "flex";
            resetCollectionBtn.style.display = "inline-flex";
        } else {
            catalogTitle.textContent = "Catálogo Completo";
            activeFilterBar.style.display = "none";
            resetCollectionBtn.style.display = "none";
        }

        if (categoriaAtiva !== "all") {
            const catNorm = normalizar(categoriaAtiva);
            filtrados = filtrados.filter((p) => {
                const pCat = normalizar(p.categoria);
                const catObj = categorias.find(
                    (c) => normalizar(c.id) === catNorm || normalizar(c.slug) === catNorm
                );
                return (
                    pCat === catNorm ||
                    (catObj && (pCat === normalizar(catObj.id) || pCat === normalizar(catObj.slug) || pCat === normalizar(catObj.nome)))
                );
            });
        }

        if (termoBusca.trim() !== "") {
            const termo = normalizar(termoBusca);
            filtrados = filtrados.filter(
                (p) =>
                    normalizar(p.nome).includes(termo) ||
                    normalizar(p.descricao).includes(termo) ||
                    normalizar(p.categoria).includes(termo)
            );
        }

        catalogCount.textContent = `${filtrados.length} ${filtrados.length === 1 ? "peça encontrada" : "peças encontradas"}`;

        const cardsHtml = filtrados
            .map(
                (p) => `
                <article class="product-card" data-id="${p.id}">
                    <div class="product-media">
                        <img class="product-img" src="${p.imagem || "./assets/favicon-logo.png"}" alt="${p.nome}">
                    </div>
                    <div class="product-info">
                        <span class="product-category">${obterNomeCategoria(p.categoria)}</span>
                        <h3 class="product-name">${p.nome}</h3>
                        <p class="product-description">${p.descricao || "Peça exclusiva RafaFit Moda Fitness."}</p>
                        <div class="product-footer">
                            <p class="product-price">${formatarMoeda(p.preco)}</p>
                            <button type="button" class="product-button">Adicionar</button>
                        </div>
                    </div>
                </article>
            `
            )
            .join("");

        const slotHtml = `
            <div class="product-card product-card--slot">
                <i class="fa-solid fa-plus"></i>
                <h4>Novo Modelo</h4>
                <p>Espaço reservado para novas peças cadastradas no CRM.</p>
            </div>
        `;

        if (filtrados.length === 0) {
            productsContainer.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3.5rem 1.5rem; color: var(--suave);">
                    <i class="fa-solid fa-bag-shopping" style="font-size: 2rem; margin-bottom: 0.75rem; opacity: 0.45;"></i>
                    <p>Nenhuma peça cadastrada para este filtro ainda.</p>
                </div>
            `;
        } else {
            productsContainer.innerHTML = cardsHtml + slotHtml;
        }
    };

    // ─── CARRINHO E CHECKOUT ──────────────────────────────────────────────────
    const abrirCarrinho = () => {
        cartSidebar.classList.add("show");
        cartOverlay.classList.add("show");
        document.body.classList.add("no-scroll");
    };

    const fecharCarrinho = () => {
        cartSidebar.classList.remove("show");
        cartOverlay.classList.remove("show");
        document.body.classList.remove("no-scroll");
    };

    const calcularDesconto = (subtotal) => {
        if (!appliedCoupon) return 0;
        if (appliedCoupon.tipo === "fixo") return Math.min(appliedCoupon.valor, subtotal);
        return subtotal * (appliedCoupon.valor / 100);
    };

    const atualizarCarrinho = () => {
        if (carrinho.length === 0) {
            cartBody.innerHTML = `<div class="cart-empty"><i class="fa-solid fa-bag-shopping"></i><p>Sua sacola está vazia.</p></div>`;
        } else {
            cartBody.innerHTML = carrinho
                .map(
                    (item) => `
                    <div class="cart-item" data-id="${item.id}">
                        <img src="${item.imagem || "./assets/favicon-logo.png"}" alt="${item.nome}" class="cart-item-img">
                        <div class="cart-item-info">
                            <h4 class="cart-item-name">${item.nome}</h4>
                            <p class="cart-item-price">${formatarMoeda(item.preco)}</p>
                            <div class="cart-item-controls">
                                <button type="button" class="quantity-btn" data-action="diminuir">-</button>
                                <span class="quantity">${item.quantidade}</span>
                                <button type="button" class="quantity-btn" data-action="aumentar">+</button>
                            </div>
                        </div>
                        <button type="button" class="remove-item-btn" aria-label="Remover">&times;</button>
                    </div>
                `
                )
                .join("");
        }

        const subtotal = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
        const discount = calcularDesconto(subtotal);
        const total = subtotal - discount;

        subtotalElem.textContent = formatarMoeda(subtotal);
        if (discount > 0) {
            cartDiscountElem.textContent = `- ${formatarMoeda(discount)}`;
            discountLineElem.style.display = "flex";
        } else {
            discountLineElem.style.display = "none";
        }
        totalElem.textContent = formatarMoeda(total);
        cartBadge.textContent = carrinho.reduce((acc, item) => acc + item.quantidade, 0);
        finishOrderBtn.disabled = carrinho.length === 0;

        if (carrinho.length > 0 && window.innerWidth <= 860) {
            bannerTotalElem.textContent = formatarMoeda(total);
            viewCartBanner.classList.add("show");
        } else {
            viewCartBanner.classList.remove("show");
        }
    };

    const adicionarAoCarrinho = (produtoId) => {
        const produto = produtosAtivos.find((p) => String(p.id) === String(produtoId));
        if (!produto) return;
        const existente = carrinho.find((i) => String(i.id) === String(produtoId));
        if (existente) existente.quantidade++;
        else carrinho.push({ ...produto, quantidade: 1 });
        atualizarCarrinho();
    };

    const finalizarPedido = () => {
        const campos =
            tipoEntrega === "delivery"
                ? ["delivery-name", "delivery-phone", "delivery-cep", "delivery-address"]
                : ["pickup-name", "pickup-date", "pickup-time"];

        let valido = true;
        campos.forEach((id) => {
            const el = document.getElementById(id);
            if (!el || el.value.trim() === "") {
                el?.classList.add("error");
                valido = false;
            } else {
                el.classList.remove("error");
            }
        });

        if (!valido) {
            alert("Por favor, preencha os campos obrigatórios destacados em vermelho.");
            return;
        }

        const subtotal = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
        const total = subtotal - calcularDesconto(subtotal);
        const cliente =
            tipoEntrega === "delivery"
                ? document.getElementById("delivery-name").value.trim()
                : document.getElementById("pickup-name").value.trim();

        registrarPedidoNoCRM({
            id: `PED-${Date.now()}`,
            cliente,
            entrega: tipoEntrega === "delivery" ? "Entrega" : "Retirada",
            total,
            status: "Novo"
        });

        const itensTxt = carrinho.map((i) => `- ${i.quantidade}x ${i.nome}`).join("\n");
        const mensagem = `*NOVO PEDIDO — ${configLoja.nomeLoja}*\n\n*Cliente:* ${cliente}\n*Modalidade:* ${tipoEntrega === "delivery" ? "Entrega" : "Retirada"}\n\n*Itens:*\n${itensTxt}\n\n*Total:* ${formatarMoeda(total)}`;
        const url = `https://wa.me/${configLoja.whatsapp || "558182362638"}?text=${encodeURIComponent(mensagem)}`;
        window.open(url, "_blank");
    };

    // ─── EVENTOS ──────────────────────────────────────────────────────────────
    collectionsGrid.addEventListener("click", (e) => {
        const card = e.target.closest(".collection-card");
        if (!card) return;
        const colId = card.dataset.collectionId;
        colecaoAtiva = colecoes.find((c) => String(c.id) === String(colId)) || {
            id: colId,
            nome: card.querySelector("h4").textContent,
            produtosIds: []
        };
        renderizarColecoes();
        renderizarProdutos();
        ativarAba("catalogo");
    });

    const limparColecao = () => {
        colecaoAtiva = null;
        renderizarColecoes();
        renderizarProdutos();
    };
    clearCollectionBtn.addEventListener("click", limparColecao);
    resetCollectionBtn.addEventListener("click", limparColecao);

    categoriesBar.addEventListener("click", (e) => {
        const btn = e.target.closest(".category-btn");
        if (!btn) return;
        categoriesBar.querySelectorAll(".category-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        categoriaAtiva = btn.dataset.category;
        renderizarProdutos();
    });

    searchInput.addEventListener("input", (e) => {
        termoBusca = e.target.value;
        if (abaAtual !== "catalogo" && termoBusca.trim() !== "") {
            ativarAba("catalogo");
        }
        renderizarProdutos();
    });

    productsContainer.addEventListener("click", (e) => {
        if (e.target.matches(".product-button")) {
            const card = e.target.closest(".product-card");
            adicionarAoCarrinho(card.dataset.id);
            abrirCarrinho();
        }
    });

    cartBody.addEventListener("click", (e) => {
        const itemEl = e.target.closest(".cart-item");
        if (!itemEl) return;
        const id = itemEl.dataset.id;
        if (e.target.matches(".quantity-btn")) {
            const item = carrinho.find((i) => String(i.id) === String(id));
            if (!item) return;
            if (e.target.dataset.action === "aumentar") item.quantidade++;
            else {
                item.quantidade--;
                if (item.quantidade <= 0) carrinho = carrinho.filter((i) => String(i.id) !== String(id));
            }
            atualizarCarrinho();
        }
        if (e.target.matches(".remove-item-btn")) {
            carrinho = carrinho.filter((i) => String(i.id) !== String(id));
            atualizarCarrinho();
        }
    });

    cartIcon.addEventListener("click", abrirCarrinho);
    closeCartBtn.addEventListener("click", fecharCarrinho);
    cartOverlay.addEventListener("click", fecharCarrinho);
    viewCartBannerBtn.addEventListener("click", abrirCarrinho);
    finishOrderBtn.addEventListener("click", finalizarPedido);

    deliveryToggleBtns.forEach((btn) =>
        btn.addEventListener("click", () => {
            deliveryToggleBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            tipoEntrega = btn.dataset.option;
            deliveryForm.style.display = tipoEntrega === "delivery" ? "block" : "none";
            pickupForm.style.display = tipoEntrega === "pickup" ? "block" : "none";
        })
    );

    document.querySelectorAll('input[name="payment"]').forEach((radio) => {
        radio.addEventListener("change", (e) => {
            trocoContainer.style.display = e.target.value === "Dinheiro" ? "block" : "none";
            document.querySelectorAll(".payment-option").forEach((l) => l.classList.remove("selected"));
            e.target.closest(".payment-option").classList.add("selected");
        });
    });

    applyCouponBtn.addEventListener("click", () => {
        const code = couponInput.value.trim().toUpperCase();
        const found = CUPONS_PADRAO.find((c) => c.codigo === code && c.ativo);
        couponFeedback.classList.remove("success", "error");
        if (!found) {
            appliedCoupon = null;
            couponFeedback.textContent = "Cupom inválido.";
            couponFeedback.classList.add("error");
        } else {
            appliedCoupon = found;
            couponFeedback.textContent = "Cupom aplicado!";
            couponFeedback.classList.add("success");
        }
        atualizarCarrinho();
    });

    // ─── INICIALIZAÇÃO ────────────────────────────────────────────────────────
    aplicarConfig();
    renderizarColecoes();
    renderizarCategorias();
    renderizarProdutos();
    atualizarCarrinho();
    ativarAba("inicio");
});

// ─── CONTROLE DO PRELOADER ────────────────────────────────────────────────────
const ocultarPreloader = () => {
    const preloader = document.getElementById("preloader");
    if (!preloader || preloader.classList.contains("fade-out")) return;
    preloader.classList.add("fade-out");
    setTimeout(() => preloader.remove(), 450);
};

window.addEventListener("load", () => {
    setTimeout(ocultarPreloader, 300);
});

// Fallback de segurança caso algum recurso externo demore a responder
setTimeout(ocultarPreloader, 3000);