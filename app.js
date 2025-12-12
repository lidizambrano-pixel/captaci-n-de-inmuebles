document.addEventListener('DOMContentLoaded', () => {

    // --- State ---
    const STORAGE_KEY = 'nexlinks_data';
    let localData = {
        categories: [],
        links: []
    };
    let currentCategory = 'all';
    let editingId = null; // ID del enlace que se está editando

    // --- DOM Elements ---
    const linksGrid = document.getElementById('linksGrid');
    const categoryNav = document.getElementById('categoryNav');
    const categorySelect = document.getElementById('category');

    // Modal Elements
    const addLinkBtn = document.getElementById('addLinkBtn');
    const addLinkModal = document.getElementById('addLinkModal');
    const closeModal = document.getElementById('closeModal');
    const addLinkForm = document.getElementById('addLinkForm');
    const modalTitle = document.getElementById('modalTitle');

    // --- Initialization ---
    initApp();

    async function initApp() {
        // 1. Intentar cargar datos del LocalStorage primero
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
            localData = JSON.parse(stored);
            console.log('Datos cargados de LocalStorage');
            renderApp();
        } else {
            // 2. Si no hay nada, intentar cargar del db.json (Mock inicial)
            try {
                // Ajuste para permitir que funcione si db.json está en la raiz o en public/
                // Asumimos que los archivos estáticos están planos en la carpeta
                const res = await fetch('../db.json');
                if (!res.ok) throw new Error('No se pudo cargar db.json');
                const initialData = await res.json();

                localData = initialData;
                saveToLocal(); // Guardar copia inicial
                console.log('Datos iniciales cargados de db.json');
            } catch (err) {
                console.warn('No se pudo cargar db.json (posiblemente por CORS/file://). Usando datos de respaldo.', err);
                // 3. Fallback extremo si falla el fetch (ej. abriendo arrastrando el archivo)
                localData = {
                    categories: ["Desarrollo", "Diseño", "Noticias", "Herramientas", "IA"],
                    links: [
                        { id: 1, title: "Ejemplo (Fallback)", url: "#", category: "Desarrollo", description: "Datos cargados por defecto al fallar la lectura del JSON." }
                    ]
                };
                saveToLocal();
            }
            renderApp();
        }
    }

    function saveToLocal() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(localData));
    }

    function renderApp() {
        renderCategories();
        populateCategorySelect();
        renderLinks();
    }

    // --- Rendering ---

    function renderCategories() {
        categoryNav.innerHTML = '';

        // Botón 'Todos'
        const allBtn = document.createElement('button');
        allBtn.className = `cat-btn ${currentCategory === 'all' ? 'active' : ''}`;
        allBtn.textContent = 'Todos';
        allBtn.addEventListener('click', () => handleCategoryClick('all'));
        categoryNav.appendChild(allBtn);

        localData.categories.forEach(cat => {
            const btn = document.createElement('button');
            btn.className = `cat-btn ${currentCategory === cat ? 'active' : ''}`;
            btn.textContent = cat;
            btn.dataset.category = cat;
            btn.addEventListener('click', () => handleCategoryClick(cat));
            categoryNav.appendChild(btn);
        });
    }

    function populateCategorySelect() {
        categorySelect.innerHTML = '<option value="" disabled selected>Selecciona una categoría</option>';
        localData.categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            categorySelect.appendChild(option);
        });
    }

    function renderLinks() {
        linksGrid.innerHTML = '';

        const filteredLinks = currentCategory === 'all'
            ? localData.links
            : localData.links.filter(link => link.category === currentCategory);

        if (filteredLinks.length === 0) {
            linksGrid.innerHTML = '<p style="text-align:center; grid-column:1/-1; color: var(--text-secondary);">No hay enlaces en esta categoría.</p>';
            return;
        }

        filteredLinks.forEach(link => {
            const card = document.createElement('div');
            card.className = 'link-card';

            // Botón de editar
            const editBtn = document.createElement('button');
            editBtn.className = 'edit-btn';
            editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
            editBtn.title = 'Editar';
            editBtn.onclick = (e) => {
                e.preventDefault(); // Evitar click en carta si hubiera
                openEditModal(link);
            };

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-category">${link.category}</div>
                    <!-- El botón se inserta programáticamente para añadir el evento fácil -->
                </div>
                <h3 class="card-title">${link.title}</h3>
                <p class="card-desc">${link.description || 'Sin descripción'}</p>
                <div class="card-actions">
                    <a href="${link.url}" target="_blank" class="card-link">
                        Visitar Sitio <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                </div>
            `;

            // Insertar botón de editar en header
            card.querySelector('.card-header').appendChild(editBtn);

            linksGrid.appendChild(card);
        });
    }

    // --- Event Handlers ---

    function handleCategoryClick(category) {
        currentCategory = category;
        renderCategories(); // Re-render para actualizar clases 'active'
        renderLinks();
    }

    function openEditModal(link) {
        editingId = link.id;
        modalTitle.textContent = 'Editar recurso';

        // Rellenar formulario
        document.getElementById('title').value = link.title;
        document.getElementById('url').value = link.url;
        document.getElementById('category').value = link.category;
        document.getElementById('description').value = link.description || '';

        // Cambiar texto botón
        addLinkForm.querySelector('button[type="submit"]').innerHTML = 'Actualizar Enlace <i class="fa-solid fa-check"></i>';

        addLinkModal.classList.add('open');
    }

    // Modal Logic
    addLinkBtn.addEventListener('click', () => {
        editingId = null; // Modo crear
        modalTitle.textContent = 'Registrar nuevo recurso';
        addLinkForm.reset();
        addLinkForm.querySelector('button[type="submit"]').innerHTML = 'Guardar Enlace <i class="fa-solid fa-arrow-right"></i>';
        addLinkModal.classList.add('open');
    });

    closeModal.addEventListener('click', () => {
        addLinkModal.classList.remove('open');
    });

    addLinkModal.addEventListener('click', (e) => {
        if (e.target === addLinkModal) {
            addLinkModal.classList.remove('open');
        }
    });

    // Form Submission
    addLinkForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const submitBtn = addLinkForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';

        // Simular pequeño delay de red
        setTimeout(() => {
            const title = document.getElementById('title').value;
            const url = document.getElementById('url').value;
            const category = document.getElementById('category').value;
            const description = document.getElementById('description').value;

            if (editingId) {
                // MODO EDICIÓN
                const linkIndex = localData.links.findIndex(l => l.id === editingId);
                if (linkIndex !== -1) {
                    localData.links[linkIndex] = {
                        ...localData.links[linkIndex], // Mantener ID original
                        title,
                        url,
                        category,
                        description
                    };
                }
            } else {
                // MODO CREACIÓN
                const newLink = {
                    id: Date.now(),
                    title,
                    url,
                    category,
                    description
                };
                localData.links.push(newLink);
            }

            // Guardar en "Base de Datos" local
            saveToLocal();

            // Actualizar UI
            renderLinks();
            addLinkForm.reset();
            addLinkModal.classList.remove('open');
            editingId = null; // Resetear estado

            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }, 600);
    });

});
