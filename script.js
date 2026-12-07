// ─── CONFIGURAÇÃO DE MODO (LOCAL x FIREBASE) ──────────────────────────────────
// Mantenha false enquanto trabalha no front-end.
// No deploy, descomente os scripts do Firebase no index.html, preencha o firebaseConfig e mude para true.
const USAR_FIREBASE = false;

const firebaseConfig = {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
};

let db = null;
if (USAR_FIREBASE && typeof firebase !== "undefined") {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
}

// ─── DADOS LOCAIS PARA DESENVOLVIMENTO FRONT-END ──────────────────────────────
const CATEGORIAS_DEMO = [
    { id: "blusas", nome: "Blusas", icone: "fa-shirt" },
    { id: "calcas", nome: "Calças", icone: "fa-tag" },
    { id: "shorts", nome: "Shorts", icone: "fa-tag" },
    { id: "conjuntos", nome: "Conjuntos", icone: "fa-gem" },
    { id: "calcados", nome: "Calçados", icone: "fa-shoe-prints" }
];

const PRODUTOS_DEMO = [
    {
        id: 1,
        nome: "Blusa Feminina Minimal",
        descricao: "Caimento leve e toque macio, ideal para composições casuais e de trabalho.",
        preco: 89.90,
        categoria: "blusas",
        imagem: "assets/blusa-feminina.jpeg",
        ativo: true
    },
    {
        id: 2,
        nome: "Blusa Manga Fluida",
        descricao: "Modelagem delicada com acabamento refinado e tecido respirável.",
        preco: 119.90,
        categoria: "blusas",
        imagem: "assets/blusa-feminina2.jpeg",
        ativo: true
    },
    {
        id: 3,
        nome: "Calça Alfaiataria Reta",
        descricao: "Cintura alta estruturada com corte reto clássico e versátil.",
        preco: 179.90,
        categoria: "calcas",
        imagem: "assets/calça-feminina.jpeg",
        ativo: true
    },
    {
        id: 4,
        nome: "Calça Pantalona Fluida",
        descricao: "Movimento elegante e cintura marcada para produções sofisticadas.",
        preco: 189.90,
        categoria: "calcas",
        imagem: "assets/Calça-Feminina-Pantalona.png",
        ativo: true
    },
    {
        id: 5,
        nome: "Conjunto Coração",
        descricao: "Detalhes delicados para complementar o visual com leveza.",
        preco: 74.90,
        categoria: "conjuntos",
        imagem: "assets/Conjunto.jpeg",
        ativo: true
    },
    {
        id: 6,
        nome: "Short Jeans Cintura Alta",
        descricao: "Lavagem clássica com barra moderna e excelente vestibilidade.",
        preco: 109.90,
        categoria: "shorts",
        imagem: "assets/Short jeans.jpeg",
        ativo: true
    },
    {
        id: 7,
        nome: "Short Alfaiataria Confort",
        descricao: "Corte solto e tecido fresco, perfeito para dias mais quentes.",
        preco: 99.90,
        categoria: "shorts",
        imagem: "assets/short-feminino.webp",
        ativo: true
    },
    {
        id: 8,
        nome: "Tênis Casual Clean",
        descricao: "Design minimalista com solado confortável para uso prolongado.",
        preco: 219.90,
        categoria: "calcados",
        imagem: "assets/Tênis.webp",
        ativo: true
    }
];

const CUPONS_DEMO = [
    { codigo: "BEMVINDA10", tipo: "percentual", valor: 10, valorMinimo: 0, ativo: true },
    { codigo: "MODA20", tipo: "fixo", valor: 20, valorMinimo: 150, ativo: true }
];

// ─── APLICAÇÃO ────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
    // Seletores globais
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
    const categoriesBar = document.getElementById("categories-bar");
    const searchInput = document.querySelector(".search-input");

    // Configurações padrão alinhadas à paleta editorial
    const CONFIG_PADRAO = {
        nomeLoja: "RA Modas",
        whatsapp: "558182362638",
        retiradaDias: [0, 1, 2, 3, 4, 5, 6],
        retiradaHoraInicio: "08:00",
        retiradaHoraFim: "18:00",
        retiradaIntervalo: 60,
        bannerUrl: "",
        corPrimaria: "#6b1d6b",
        corSecundaria: "#18a0b8"
    };

    let produtos = [...PRODUTOS_DEMO];
    let categorias = [...CATEGORIAS_DEMO];
    let coupons = [...CUPONS_DEMO];
    let configLoja = { ...CONFIG_PADRAO };

    // Carregamento via Firebase (ativo apenas quando USAR_FIREBASE = true)
    if (USAR_FIREBASE && db) {
        try {
            const snap = await db.collection("produtos").where("ativo", "!=", false).get();
            produtos = snap.docs.map((d) => ({ ...d.data() }));
        } catch (e) {
            console.error("Erro ao carregar produtos do Firebase:", e);
        }

        try {
            const catSnap = await db.collection("categorias").get();
            categorias = catSnap.docs.map((d) => ({ ...d.data() })).filter((c) => c.id !== "all");
        } catch (e) {
            console.error("Erro ao carregar categorias do Firebase:", e);
        }

        try {
            const cuponsSnap = await db.collection("cupons").get();
            coupons = cuponsSnap.docs.map((d) => ({ docId: d.id, ...d.data() }));
        } catch (e) {
            console.error("Erro ao carregar cupons do Firebase:", e);
        }

        try {
            const configDoc = await db.collection("configuracoes").doc("geral").get();
            if (configDoc.exists) configLoja = { ...CONFIG_PADRAO, ...configDoc.data() };
        } catch (e) {
            console.error("Erro ao carregar configurações da loja:", e);
        }
    }

    // Renderizar barra de categorias
    const renderizarCategoriasBar = () => {
        const botoesExtra = categorias
            .map(
                (c) => `
                <button class="category-btn" data-category="${c.id}">
                    <i class="fa-solid ${c.icone || "fa-tag"}"></i> ${c.nome}
                </button>
            `
            )
            .join("");

        categoriesBar.innerHTML = `
            <button class="category-btn active" data-category="all">
                <i class="fa-solid fa-border-all"></i> Todos
            </button>
            ${botoesExtra}
        `;
    };
    renderizarCategoriasBar();

    // Aplicar configurações da loja
    const aplicarConfiguracoesDaLoja = () => {
        document.title = `${configLoja.nomeLoja} — Vitrine Editorial`;

        const headerEl = document.querySelector(".site-header");
        if (headerEl && configLoja.bannerUrl) {
            headerEl.style.backgroundImage = `url("${configLoja.bannerUrl}")`;
            headerEl.classList.add("header--banner");
        }

        const root = document.documentElement;
        if (configLoja.corPrimaria) {
            root.style.setProperty("--primaria", configLoja.corPrimaria);
            root.style.setProperty("--primary-color", configLoja.corPrimaria);
        }
        if (configLoja.corSecundaria) {
            root.style.setProperty("--secundaria", configLoja.corSecundaria);
            root.style.setProperty("--secondary-color", configLoja.corSecundaria);
        }

        const logoTitleEl = document.querySelector(".logo h1");
        if (logoTitleEl) logoTitleEl.textContent = configLoja.nomeLoja;

        const footerEl = document.querySelector("footer p");
        if (footerEl) {
            const ano = new Date().getFullYear();
            footerEl.textContent = `${ano} - ${configLoja.nomeLoja}. Todos os direitos reservados.`;
        }

        const pickupDateInput = document.getElementById("pickup-date");
        if (pickupDateInput) {
            const hoje = new Date();
            pickupDateInput.min = hoje.toISOString().split("T")[0];
        }

        const pickupTimeSelect = document.getElementById("pickup-time");
        if (pickupTimeSelect) {
            const [hIni, mIni] = configLoja.retiradaHoraInicio.split(":").map(Number);
            const [hFim, mFim] = configLoja.retiradaHoraFim.split(":").map(Number);
            const inicioMin = hIni * 60 + mIni;
            const fimMin = hFim * 60 + mFim;
            const passo = configLoja.retiradaIntervalo || 60;

            let opcoes = `<option value="" disabled selected>Selecione</option>`;
            for (let m = inicioMin; m <= fimMin; m += passo) {
                const h = String(Math.floor(m / 60)).padStart(2, "0");
                const min = String(m % 60).padStart(2, "0");
                opcoes += `<option value="${h}:${min}">${h}:${min}</option>`;
            }
            pickupTimeSelect.innerHTML = opcoes;
        }
    };
    aplicarConfiguracoesDaLoja();

    // Estado da aplicação
    let carrinho = [];
    let tipoEntrega = "delivery";
    let appliedCoupon = null;
    let categoriaAtiva = "all";
    let termoBusca = "";

    const formatarMoeda = (v) =>
        Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const obterNomeCategoria = (catId) => {
        const encontrada = categorias.find((c) => c.id === catId);
        return encontrada ? encontrada.nome : "Coleção";
    };

    const getScrollbarWidth = () =>
        window.innerWidth - document.documentElement.clientWidth;

    const lockScroll = () => {
        document.body.style.paddingRight = `${getScrollbarWidth()}px`;
        document.body.classList.add("no-scroll");
    };

    const unlockScroll = () => {
        document.body.style.paddingRight = "";
        document.body.classList.remove("no-scroll");
    };

    const abrirCarrinho = () => {
        cartSidebar.classList.add("show");
        cartOverlay.classList.add("show");
        lockScroll();
    };

    const fecharCarrinho = () => {
        cartSidebar.classList.remove("show");
        cartOverlay.classList.remove("show");
        unlockScroll();
    };

    const animacaoVoarParaCarrinho = (productCard) => {
        const productImg = productCard.querySelector(".product-img");
        if (!productImg) return;

        const imgRect = productImg.getBoundingClientRect();
        const cartRect = cartIcon.getBoundingClientRect();
        const flyingImg = document.createElement("img");

        flyingImg.src = productImg.src;
        flyingImg.classList.add("product-image-fly");
        flyingImg.style.left = `${imgRect.left}px`;
        flyingImg.style.top = `${imgRect.top}px`;
        flyingImg.style.width = `${imgRect.width}px`;
        flyingImg.style.height = `${imgRect.height}px`;
        document.body.appendChild(flyingImg);

        requestAnimationFrame(() => {
            flyingImg.style.left = `${cartRect.left + cartRect.width / 2}px`;
            flyingImg.style.top = `${cartRect.top + cartRect.height / 2}px`;
            flyingImg.style.width = "0px";
            flyingImg.style.height = "0px";
            flyingImg.style.opacity = "0";
        });

        flyingImg.addEventListener("transitionend", () => flyingImg.remove());
    };

    // Filtrar e renderizar vitrine editorial
    const filtrarEMostrarProdutos = () => {
        let produtosFiltrados = produtos;

        if (categoriaAtiva !== "all") {
            produtosFiltrados = produtosFiltrados.filter(
                (produto) => produto.categoria === categoriaAtiva
            );
        }

        if (termoBusca.trim() !== "") {
            const termo = termoBusca.toLowerCase();
            produtosFiltrados = produtosFiltrados.filter(
                (produto) =>
                    produto.nome.toLowerCase().includes(termo) ||
                    (produto.descricao || "").toLowerCase().includes(termo)
            );
        }

        const container = document.querySelector(".products-container");
        if (produtosFiltrados.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1.5rem; color: var(--suave);">
                    <i class="fa-solid fa-box-open" style="font-size: 2.2rem; margin-bottom: 0.75rem; opacity: 0.5;"></i>
                    <p style="font-size: 1rem; font-weight: 500;">Nenhum produto encontrado para este filtro.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = produtosFiltrados
            .map(
                (p) => `
                <article class="product-card" data-id="${p.id}">
                    <div class="product-media">
                        <img class="product-img" src="${p.imagem}" alt="${p.nome}">
                    </div>
                    <div class="product-info">
                        <span class="product-category">${obterNomeCategoria(p.categoria)}</span>
                        <h3 class="product-name">${p.nome}</h3>
                        <p class="product-description">${p.descricao || ""}</p>
                        <div class="product-footer">
                            <p class="product-price">${formatarMoeda(p.preco)}</p>
                            <button type="button" class="product-button">Adicionar</button>
                        </div>
                    </div>
                </article>
            `
            )
            .join("");
    };

    // Carrinho
    const adicionarAoCarrinho = (produtoId, productCard) => {
        if (productCard) animacaoVoarParaCarrinho(productCard);
        const produto = produtos.find((p) => String(p.id) === String(produtoId));
        if (!produto) return;

        const itemNoCarrinho = carrinho.find((item) => String(item.id) === String(produtoId));
        if (itemNoCarrinho) {
            itemNoCarrinho.quantidade++;
        } else {
            carrinho.push({ ...produto, quantidade: 1 });
        }
        atualizarCarrinho();
    };

    const alterarQuantidade = (produtoId, acao) => {
        const item = carrinho.find((i) => String(i.id) === String(produtoId));
        if (!item) return;

        if (acao === "aumentar") {
            item.quantidade++;
        } else if (acao === "diminuir") {
            item.quantidade--;
            if (item.quantidade <= 0) {
                carrinho = carrinho.filter((i) => String(i.id) !== String(produtoId));
            }
        }
        atualizarCarrinho();
    };

    const calcularDesconto = (subtotal) => {
        if (!appliedCoupon) return 0;
        if (appliedCoupon.tipo === "fixo") {
            return Math.min(appliedCoupon.valor, subtotal);
        }
        return subtotal * (appliedCoupon.valor / 100);
    };

    const atualizarCarrinho = () => {
        if (carrinho.length === 0) {
            cartBody.innerHTML = `
                <div class="cart-empty">
                    <i class="fa-solid fa-bag-shopping"></i>
                    <p>Sua sacola está vazia.</p>
                </div>
            `;
        } else {
            cartBody.innerHTML = carrinho
                .map(
                    (item) => `
                    <div class="cart-item" data-id="${item.id}">
                        <img src="${item.imagem}" alt="${item.nome}" class="cart-item-img">
                        <div class="cart-item-info">
                            <h4 class="cart-item-name">${item.nome}</h4>
                            <p class="cart-item-price">${formatarMoeda(item.preco)}</p>
                            <div class="cart-item-controls">
                                <button type="button" class="quantity-btn" data-action="diminuir">-</button>
                                <span class="quantity">${item.quantidade}</span>
                                <button type="button" class="quantity-btn" data-action="aumentar">+</button>
                            </div>
                        </div>
                        <button type="button" class="remove-item-btn" aria-label="Remover item">&times;</button>
                    </div>
                `
                )
                .join("");
        }

        const subtotal = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0);

        if (appliedCoupon && appliedCoupon.valorMinimo && subtotal < appliedCoupon.valorMinimo) {
            appliedCoupon = null;
            couponFeedback.textContent = "Cupom removido: o pedido não atinge mais o valor mínimo.";
            couponFeedback.classList.remove("success");
            couponFeedback.classList.add("error");
        }

        const discountAmount = calcularDesconto(subtotal);
        const total = subtotal - discountAmount;

        subtotalElem.textContent = formatarMoeda(subtotal);
        if (discountAmount > 0) {
            cartDiscountElem.textContent = `- ${formatarMoeda(discountAmount)}`;
            discountLineElem.style.display = "flex";
        } else {
            discountLineElem.style.display = "none";
        }

        totalElem.textContent = formatarMoeda(total);
        cartBadge.textContent = carrinho.reduce((acc, item) => acc + item.quantidade, 0);
        finishOrderBtn.disabled = carrinho.length === 0;

        if (carrinho.length > 0 && window.innerWidth <= 820) {
            bannerTotalElem.textContent = formatarMoeda(total);
            viewCartBanner.classList.add("show");
        } else {
            viewCartBanner.classList.remove("show");
        }
    };

    const applyCoupon = () => {
        const code = couponInput.value.trim().toUpperCase();
        const subtotal = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
        const foundCoupon = coupons.find((c) => c.codigo === code);

        couponFeedback.classList.remove("success", "error");

        if (!foundCoupon) {
            appliedCoupon = null;
            couponFeedback.textContent = "Cupom inválido.";
            couponFeedback.classList.add("error");
        } else if (foundCoupon.ativo === false) {
            appliedCoupon = null;
            couponFeedback.textContent = "Este cupom não está mais disponível.";
            couponFeedback.classList.add("error");
        } else if (foundCoupon.validade && new Date(`${foundCoupon.validade}T23:59:59`) < new Date()) {
            appliedCoupon = null;
            couponFeedback.textContent = "Este cupom expirou.";
            couponFeedback.classList.add("error");
        } else if (foundCoupon.valorMinimo && subtotal < foundCoupon.valorMinimo) {
            appliedCoupon = null;
            couponFeedback.textContent = `Pedido mínimo de ${formatarMoeda(foundCoupon.valorMinimo)} para usar este cupom.`;
            couponFeedback.classList.add("error");
        } else {
            appliedCoupon = foundCoupon;
            couponFeedback.textContent = "Cupom aplicado com sucesso!";
            couponFeedback.classList.add("success");
        }
        atualizarCarrinho();
    };

    const finalizarPedido = () => {
        let valid = true;
        const fieldsToValidate =
            tipoEntrega === "delivery"
                ? ["delivery-name", "delivery-phone", "delivery-cep", "delivery-address"]
                : ["pickup-name", "pickup-date", "pickup-time"];

        if (tipoEntrega === "pickup") {
            const dataInput = document.getElementById("pickup-date");
            if (dataInput.value) {
                const [ano, mes, dia] = dataInput.value.split("-").map(Number);
                const diaSemana = new Date(ano, mes - 1, dia).getDay();
                if (!configLoja.retiradaDias.includes(diaSemana)) {
                    dataInput.classList.add("error");
                    alert("A loja não realiza retiradas no dia selecionado. Escolha outra data.");
                    return;
                }
            }
        }

        fieldsToValidate.forEach((id) => {
            const el = document.getElementById(id);
            let isFieldValid = el.value.trim() !== "";

            if (id.includes("name") && isFieldValid) {
                if (el.value.trim().split(" ").filter(Boolean).length < 2) {
                    isFieldValid = false;
                }
            }

            if (!isFieldValid) {
                el.classList.add("error");
                valid = false;
            } else {
                el.classList.remove("error");
            }
        });

        if (!valid) {
            alert("Por favor, preencha todos os campos obrigatórios destacados em vermelho.");
            return;
        }

        const numeroWhatsApp = configLoja.whatsapp;
        const itensPedido = carrinho.map((item) => `  - ${item.quantidade}x ${item.nome}`).join("\n");
        const subtotal = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
        const discountAmount = calcularDesconto(subtotal);
        const cupomInfo = appliedCoupon
            ? `\n*Cupom Aplicado:* ${appliedCoupon.codigo} (${formatarMoeda(discountAmount)})`
            : "";
        const total = subtotal - discountAmount;

        let mensagem = `*-- NOVO PEDIDO ${configLoja.nomeLoja} --*\n\n*Itens:*\n${itensPedido}\n\n*Subtotal:* ${formatarMoeda(subtotal)}${cupomInfo}\n*Total:* ${formatarMoeda(total)}\n\n-------------------------\n\n`;

        if (tipoEntrega === "delivery") {
            const nome = document.getElementById("delivery-name").value;
            const phone = document.getElementById("delivery-phone").value;
            const cep = document.getElementById("delivery-cep").value;
            const address = document.getElementById("delivery-address").value;
            const paymentMethod = document.querySelector('input[name="payment"]:checked').value;

            let paymentInfo = `*Forma de Pagamento:* ${paymentMethod}`;
            if (paymentMethod === "Dinheiro") {
                const troco = document.getElementById("troco-para").value;
                paymentInfo += troco ? ` (Troco para R$ ${troco})` : " (Não precisa de troco)";
            }

            mensagem += `*Tipo de Pedido:* Entrega\n\n*Nome:* ${nome}\n*Telefone:* ${phone}\n*CEP:* ${cep}\n*Endereço:* ${address}\n\n${paymentInfo}`;
        } else {
            const nome = document.getElementById("pickup-name").value;
            const dataInput = document.getElementById("pickup-date").value;
            const hora = document.getElementById("pickup-time").value;
            const [year, month, day] = dataInput.split("-");
            const dataFormatada = `${day}/${month}/${year}`;

            mensagem += `*Tipo de Pedido:* Retirada\n\n*Nome para Retirada:* ${nome}\n*Data Agendada:* ${dataFormatada}\n*Hora Agendada:* ${hora}`;
        }

        const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagem)}`;
        window.open(url, "_blank");
    };

    // Event Listeners
    cartIcon.addEventListener("click", abrirCarrinho);
    closeCartBtn.addEventListener("click", fecharCarrinho);
    cartOverlay.addEventListener("click", fecharCarrinho);
    applyCouponBtn.addEventListener("click", applyCoupon);
    finishOrderBtn.addEventListener("click", finalizarPedido);
    viewCartBannerBtn.addEventListener("click", abrirCarrinho);

    categoriesBar.addEventListener("click", (e) => {
        const btn = e.target.closest(".category-btn");
        if (!btn) return;
        categoriesBar.querySelectorAll(".category-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        categoriaAtiva = btn.dataset.category;
        filtrarEMostrarProdutos();
    });

    searchInput.addEventListener("input", (e) => {
        termoBusca = e.target.value;
        filtrarEMostrarProdutos();
    });

    document.querySelector(".products-container").addEventListener("click", (e) => {
        if (e.target.matches(".product-button")) {
            const productCard = e.target.closest(".product-card");
            adicionarAoCarrinho(productCard.dataset.id, productCard);
        }
    });

    cartBody.addEventListener("click", (e) => {
        const cartItem = e.target.closest(".cart-item");
        if (!cartItem) return;

        const produtoId = cartItem.dataset.id;
        if (e.target.matches(".quantity-btn")) {
            alterarQuantidade(produtoId, e.target.dataset.action);
        }
        if (e.target.matches(".remove-item-btn")) {
            carrinho = carrinho.filter((i) => String(i.id) !== String(produtoId));
            atualizarCarrinho();
        }
    });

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
            document.querySelectorAll(".payment-option").forEach((label) => label.classList.remove("selected"));
            e.target.closest(".payment-option").classList.add("selected");
        });
    });

    document
        .querySelectorAll(
            "#delivery-form-container input[required], #delivery-form-container textarea[required], #pickup-form-container input[required], #pickup-form-container select[required]"
        )
        .forEach((input) => {
            input.addEventListener("input", () => {
                if (input.value.trim() !== "") input.classList.remove("error");
            });
        });

    // Inicialização
    filtrarEMostrarProdutos();
    atualizarCarrinho();
});