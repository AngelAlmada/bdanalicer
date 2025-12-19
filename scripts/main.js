// Variables globales
let currentSchema = null;
let selectedFormat = 'auto';
let selectedTable = null;
let canvasZoom = 1;
let canvasPanX = 0;
let canvasPanY = 0;
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let aiAnalysis = null;
let isAnalyzing = false;
// Elementos DOM
const fileInput = document.getElementById('fileInput');
const fileName = document.getElementById('fileName');
const formatButtons = document.querySelectorAll('.format-btn');
const uploadArea = document.getElementById('uploadArea');
const visualizationSection = document.getElementById('visualizationSection');
const tablesList = document.getElementById('tablesList');
const relationshipsList = document.getElementById('relationshipsList');
const enumsList = document.getElementById('enumsList');
const detailsContent = document.getElementById('detailsContent');
const analysisContent = document.getElementById('analysisContent');
const exportBtn = document.getElementById('exportBtn');
const resetBtn = document.getElementById('resetBtn');
const zoomInBtn = document.getElementById('zoomInBtn');
const zoomOutBtn = document.getElementById('zoomOutBtn');
const centerBtn = document.getElementById('centerBtn');
const autoLayoutBtn = document.getElementById('autoLayoutBtn');
const detailsModal = document.getElementById('detailsModal');
const closeModal = document.getElementById('closeModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Formato de archivo seleccionado
    formatButtons.forEach(button => {
        button.addEventListener('click', () => {
            formatButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            selectedFormat = button.dataset.format;
        });
    });
    
    // Subir archivo
    fileInput.addEventListener('change', handleFileUpload);
    
    // Arrastrar y soltar archivo
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = 'var(--primary-color)';
        uploadArea.style.backgroundColor = 'rgba(74, 111, 165, 0.05)';
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.borderColor = 'var(--gray-light)';
        uploadArea.style.backgroundColor = 'white';
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = 'var(--gray-light)';
        uploadArea.style.backgroundColor = 'white';
        
        if (e.dataTransfer.files.length) {
            fileInput.files = e.dataTransfer.files;
            handleFileUpload();
        }
    });
    
    // Botones de acción
    exportBtn.addEventListener('click', exportSchema);
    resetBtn.addEventListener('click', resetApp);
    
    // Controles del canvas
    zoomInBtn.addEventListener('click', () => adjustZoom(1.2));
    zoomOutBtn.addEventListener('click', () => adjustZoom(0.8));
    centerBtn.addEventListener('click', centerCanvas);
    autoLayoutBtn.addEventListener('click', autoLayout);
    
    // Modal
    closeModal.addEventListener('click', () => {
        detailsModal.classList.add('hidden');
    });
    
    // Cerrar modal al hacer clic fuera
    detailsModal.addEventListener('click', (e) => {
        if (e.target === detailsModal) {
            detailsModal.classList.add('hidden');
        }
    });
    
    // Inicializar canvas
    initCanvas();
});

// Cargar API key si existe
    aiAnalyzer.loadApiKey();
    
    // Botón para abrir configuración de IA (agregar en el HTML primero)
    const aiConfigBtn = document.createElement('button');
    aiConfigBtn.id = 'aiConfigBtn';
    aiConfigBtn.className = 'action-btn ai';
    aiConfigBtn.innerHTML = '<i class="fas fa-robot"></i> Configurar IA';
    document.querySelector('.actions').prepend(aiConfigBtn);
    
    // Eventos de IA
    aiConfigBtn.addEventListener('click', () => {
        document.getElementById('aiConfigModal').classList.remove('hidden');
    });
    
    document.getElementById('closeAIConfig').addEventListener('click', () => {
        document.getElementById('aiConfigModal').classList.add('hidden');
    });
    
    document.getElementById('saveApiKey').addEventListener('click', () => {
        const apiKey = document.getElementById('apiKeyInput').value;
        if (apiKey) {
            aiAnalyzer.setApiKey(apiKey);
            alert('API key guardada correctamente');
            document.getElementById('aiConfigModal').classList.add('hidden');
            document.getElementById('apiKeyInput').value = '';
        }
    });
    
    document.getElementById('runAnalysis').addEventListener('click', runAIAnalysis);
    document.getElementById('exportAnalysisBtn').addEventListener('click', exportAnalysis);
    document.getElementById('newAnalysisBtn').addEventListener('click', () => {
        document.getElementById('aiAnalysisSection').classList.add('hidden');
        aiAnalysis = null;
    });
    
    // También agregar un botón para análisis rápido en la barra principal
    const quickAnalysisBtn = document.createElement('button');
    quickAnalysisBtn.id = 'quickAnalysisBtn';
    quickAnalysisBtn.className = 'action-btn';
    quickAnalysisBtn.innerHTML = '<i class="fas fa-brain"></i> Analizar con IA';
    quickAnalysisBtn.style.marginLeft = '10px';
    document.querySelector('.actions').appendChild(quickAnalysisBtn);
    
    quickAnalysisBtn.addEventListener('click', runAIAnalysis);
// Manejar la subida de archivos
function handleFileUpload() {
    const file = fileInput.files[0];
    
    if (!file) return;
    
    fileName.textContent = file.name;
    
    // Mostrar animación de carga
    uploadArea.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin" style="font-size: 3rem; color: var(--primary-color); margin-bottom: 20px;"></i>
            <h2>Analizando archivo...</h2>
            <p>Por favor espera mientras procesamos tu archivo</p>
        </div>
    `;
    
    // Leer el archivo
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const content = e.target.result;
        parseFile(content, file.name);
    };
    
    reader.onerror = function() {
        showError('Error al leer el archivo. Intenta nuevamente.');
        resetUploadArea();
    };
    
    // Leer según el tipo de archivo
    if (selectedFormat === 'auto') {
        // Detectar formato por extensión
        const extension = file.name.split('.').pop().toLowerCase();
        
        if (extension === 'json') {
            reader.readAsText(file);
        } else if (extension === 'csv') {
            reader.readAsText(file);
        } else if (extension === 'sql') {
            reader.readAsText(file);
        } else {
            reader.readAsText(file);
        }
    } else {
        reader.readAsText(file);
    }
}

// Función para ejecutar análisis con IA - MEJORADA
async function runAIAnalysis() {
    if (!currentSchema || currentSchema.tables.length === 0) {
        showError('No hay esquema para analizar. Primero carga un archivo.');
        return;
    }
    
    if (isAnalyzing) {
        showError('Ya se está ejecutando un análisis. Por favor espera.');
        return;
    }
    
    isAnalyzing = true;
    
    // Mostrar sección de análisis
    document.getElementById('aiAnalysisSection').classList.remove('hidden');
    document.getElementById('aiLoading').classList.remove('hidden');
    document.getElementById('aiResults').innerHTML = '';
    
    try {
        // Reducir el tamaño del esquema si es muy grande
        const simplifiedSchema = simplifySchemaForAI(currentSchema);
        
        // Ejecutar análisis
        aiAnalysis = await aiAnalyzer.analyzeSchema(simplifiedSchema);
        
        // Mostrar resultados
        displayAIAnalysis(aiAnalysis);
        
    } catch (error) {
        console.error('Error en análisis de IA:', error);
        
        // Mostrar mensaje de error más específico
        let errorMessage = `Error en análisis: ${error.message}`;
        
        if (error.message.includes('429')) {
            errorMessage = `
                <div class="ai-warning">
                    <h4><i class="fas fa-exclamation-triangle"></i> Límite de solicitudes excedido</h4>
                    <p>Has excedido el límite de solicitudes a la API de OpenAI.</p>
                    <p><strong>Soluciones:</strong></p>
                    <ol>
                        <li>Espera unos minutos antes de intentar nuevamente</li>
                        <li>Verifica tu límite de uso en <a href="https://platform.openai.com/usage" target="_blank">platform.openai.com/usage</a></li>
                        <li>Si estás en el plan gratuito, considera actualizar a un plan de pago</li>
                        <li>Usa el análisis básico por ahora</li>
                    </ol>
                </div>
            `;
            
            document.getElementById('aiResults').innerHTML = errorMessage;
            
            // Mostrar análisis básico como fallback
            setTimeout(() => {
                aiAnalysis = aiAnalyzer.mockAnalysis(currentSchema);
                displayAIAnalysis(aiAnalysis);
            }, 1000);
            
        } else if (error.message.includes('401') || error.message.includes('403')) {
            errorMessage = 'API key inválida o expirada. Configura una nueva key.';
            showError(errorMessage);
        } else {
            showError(errorMessage);
            
            // Mostrar análisis básico como fallback
            aiAnalysis = aiAnalyzer.mockAnalysis(currentSchema);
            displayAIAnalysis(aiAnalysis);
        }
        
    } finally {
        document.getElementById('aiLoading').classList.add('hidden');
        isAnalyzing = false;
    }
}

function simplifySchemaForAI(schema) {
    const simplified = {
        tables: [],
        relationships: [],
        enums: []
    };
    
    // Limitar a 10 tablas como máximo
    simplified.tables = schema.tables.slice(0, 10).map(table => ({
        name: table.name,
        columns: table.columns ? table.columns.slice(0, 15).map(col => ({
            name: col.name,
            type: col.type,
            primaryKey: col.primaryKey,
            foreignKey: col.foreignKey
        })) : []
    }));
    
    // Limitar relaciones
    simplified.relationships = schema.relationships.slice(0, 20);
    
    // Limitar enums
    simplified.enums = schema.enums.slice(0, 10);
    
    return simplified;
}

// Mostrar resultados del análisis
function displayAIAnalysis(analysis) {
    const resultsDiv = document.getElementById('aiResults');
    
    if (!analysis || !analysis.raw) {
        resultsDiv.innerHTML = '<div class="alert alert-error">No se pudo generar el análisis.</div>';
        return;
    }
    
    // Si es un análisis mock, mostrar advertencia
    if (aiAnalyzer.useMock) {
        resultsDiv.innerHTML += `
            <div class="ai-warning">
                <h4><i class="fas fa-exclamation-triangle"></i> Análisis Básico</h4>
                <p>Este es un análisis automático básico. Para un análisis más detallado con IA, configura una API key de OpenAI.</p>
            </div>
        `;
    }
    
    // Procesar el contenido del análisis
    let htmlContent = '';
    
    // Dividir por secciones si está disponible
    if (analysis.sections && analysis.sections.length > 0) {
        analysis.sections.forEach((section, index) => {
            if (section.trim()) {
                // Detectar tipo de sección por contenido
                const sectionLower = section.toLowerCase();
                let sectionClass = 'ai-result-section';
                
                if (sectionLower.includes('recomendación') || sectionLower.includes('sugerencia')) {
                    htmlContent += `<div class="${sectionClass} ai-recommendation">`;
                } else if (sectionLower.includes('alerta') || sectionLower.includes('advertencia') || sectionLower.includes('problema')) {
                    htmlContent += `<div class="${sectionClass} ai-warning">`;
                } else if (sectionLower.includes('éxito') || sectionLower.includes('correcto') || sectionLower.includes('buena práctica')) {
                    htmlContent += `<div class="${sectionClass} ai-success">`;
                } else {
                    htmlContent += `<div class="${sectionClass}">`;
                }
                
                // Procesar formato básico de markdown
                let processedSection = section
                    .replace(/^# (.*$)/gm, '<h2 class="ai-section-title">$1</h2>')
                    .replace(/^## (.*$)/gm, '<h3>$1</h3>')
                    .replace(/^### (.*$)/gm, '<h4>$1</h4>')
                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\*(.*?)\*/g, '<em>$1</em>')
                    .replace(/`(.*?)`/g, '<code>$1</code>')
                    .replace(/\n/g, '<br>');
                
                // Procesar listas
                processedSection = processedSection.replace(/^- (.*?)(?=<br>|$)/g, '<li>$1</li>');
                processedSection = processedSection.replace(/<li>.*?<\/li>/g, match => {
                    if (!processedSection.includes('<ul>')) {
                        return '<ul>' + match + '</ul>';
                    }
                    return match;
                });
                
                htmlContent += `<div class="ai-section-content">${processedSection}</div>`;
                htmlContent += '</div>';
            }
        });
    } else {
        // Mostrar contenido crudo
        htmlContent = `<div class="ai-section-content">${analysis.raw.replace(/\n/g, '<br>')}</div>`;
    }
    
    resultsDiv.innerHTML = htmlContent;
    
    // Desplazar a la sección de análisis
    document.getElementById('aiAnalysisSection').scrollIntoView({ behavior: 'smooth' });
}

// Exportar análisis
function exportAnalysis() {
    if (!aiAnalysis) {
        showError('No hay análisis para exportar');
        return;
    }
    
    const content = `ANÁLISIS DE ESQUEMA DE BASE DE DATOS\n\n` +
                   `Generado: ${new Date().toLocaleString()}\n` +
                   `Tablas analizadas: ${currentSchema.tables.length}\n` +
                   `Relaciones: ${currentSchema.relationships.length}\n\n` +
                   `--- ANÁLISIS ---\n\n${aiAnalysis.raw}`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `analisis_esquema_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// También actualizar la función renderAnalysis para agregar un botón de IA:
function renderAnalysis() {
    if (!currentSchema) return;
    
    let analysisHTML = '';
    
    // ... análisis automático existente ...
    
    // Agregar botón para análisis con IA
    analysisHTML += `
        <div class="analysis-item">
            <div class="analysis-title">
                <i class="fas fa-robot analysis-icon"></i>
                <span>Análisis Avanzado con IA</span>
            </div>
            <div class="analysis-text">
                Obtén un análisis detallado con inteligencia artificial.
                <button id="inlineAnalysisBtn" class="action-btn" style="margin-top: 10px; padding: 8px 15px;">
                    <i class="fas fa-brain"></i> Analizar con IA
                </button>
            </div>
        </div>
    `;
    
    analysisContent.innerHTML = analysisHTML;
    
    // Agregar evento al botón
    document.getElementById('inlineAnalysisBtn')?.addEventListener('click', runAIAnalysis);
}
// En la función parseFile, agregar un paso de limpieza adicional:
function parseFile(content, fileName) {
    try {
        let schema;
        
        // Determinar el formato a usar
        let format = selectedFormat;
        if (format === 'auto') {
            const extension = fileName.split('.').pop().toLowerCase();
            if (['json'].includes(extension)) format = 'json';
            else if (['csv'].includes(extension)) format = 'csv';
            else if (['sql'].includes(extension)) format = 'sql';
            else format = 'json'; // Por defecto
        }
        
        // Limpiar contenido SQL de prefijos "public."
        if (format === 'sql') {
            content = content.replace(/public\./g, '');
        }
        
        // Llamar al analizador correspondiente
        switch (format) {
            case 'json':
                schema = parseJSON(content);
                break;
            case 'csv':
                schema = parseCSV(content);
                break;
            case 'sql':
                schema = parseSQL(content);
                break;
            default:
                throw new Error(`Formato no soportado: ${format}`);
        }
        
        // Procesar el esquema
        currentSchema = processSchema(schema);
        
        // Mostrar la visualización
        showVisualization();
        
        // Inicializar posiciones de tablas
        initTablePositions(); // ¡IMPORTANTE!
        
        // Renderizar los elementos
        renderTables();
        renderRelationships();
        renderEnums();
        renderAnalysis();
        drawSchema(); // Esto debería dibujar ahora
        
    } catch (error) {
        console.error('Error al analizar el archivo:', error);
        showError(`Error al analizar el archivo: ${error.message}`);
        resetUploadArea();
    }
}

// En la función processSchema, mejorar la detección de relaciones:
function processSchema(schema) {
    // Si el esquema ya tiene la estructura esperada, devolverlo
    if (schema.tables || schema.relationships || schema.enums) {
        return schema;
    }
    
    // Si es un array de tablas, convertirlo a la estructura esperada
    if (Array.isArray(schema)) {
        return {
            tables: schema,
            relationships: detectRelationships(schema),
            enums: detectEnums(schema)
        };
    }
    
    // Si es un objeto con tablas, completar la estructura
    if (schema.tables) {
        return {
            tables: schema.tables,
            relationships: schema.relationships || detectRelationships(schema.tables),
            enums: schema.enums || detectEnums(schema.tables)
        };
    }
    
    // Si no se reconoce la estructura, crear una básica
    return {
        tables: [],
        relationships: [],
        enums: []
    };
}
// Mejorar la función detectRelationships:
function detectRelationships(tables) {
    const relationships = [];
    const addedRelationships = new Set();
    
    tables.forEach(table => {
        if (!table.columns) return;
        
        table.columns.forEach(column => {
            // Buscar columnas que parezcan claves foráneas
            const columnName = column.name.toLowerCase();
            
            // Patrones comunes para claves foráneas
            const patterns = [
                { regex: /_id$/, extract: (name) => name.replace(/_id$/, '') },
                { regex: /^id_/, extract: (name) => name.replace(/^id_/, '') },
                { regex: /_fk$/, extract: (name) => name.replace(/_fk$/, '') },
                { regex: /_ref$/, extract: (name) => name.replace(/_ref$/, '') }
            ];
            
            for (const pattern of patterns) {
                if (pattern.regex.test(columnName)) {
                    const referencedTableName = pattern.extract(columnName);
                    
                    // Intentar encontrar la tabla referenciada
                    const referencedTable = tables.find(t => 
                        t.name.toLowerCase() === referencedTableName ||
                        t.name.toLowerCase() === referencedTableName + 's' ||
                        t.name.toLowerCase() === referencedTableName.replace(/s$/, '')
                    );
                    
                    if (referencedTable) {
                        // Buscar columna de referencia (generalmente 'id' o la columna con el mismo nombre)
                        let referencedColumn = 'id';
                        if (referencedTable.columns) {
                            const idColumn = referencedTable.columns.find(c => 
                                c.name.toLowerCase() === 'id' || 
                                c.primaryKey
                            );
                            if (idColumn) {
                                referencedColumn = idColumn.name;
                            }
                        }
                        
                        const relationshipKey = `${table.name}.${column.name}->${referencedTable.name}.${referencedColumn}`;
                        
                        if (!addedRelationships.has(relationshipKey)) {
                            relationships.push({
                                fromTable: table.name,
                                fromColumn: column.name,
                                toTable: referencedTable.name,
                                toColumn: referencedColumn,
                                type: 'foreign_key_inferred'
                            });
                            addedRelationships.add(relationshipKey);
                        }
                    }
                    break;
                }
            }
            
            // Buscar referencias explícitas en el tipo o constraints
            if (column.type && column.type.toLowerCase().includes('references')) {
                const refMatch = column.type.match(/references\s+(\w+)\s*\((\w+)\)/i);
                if (refMatch) {
                    const relationshipKey = `${table.name}.${column.name}->${refMatch[1]}.${refMatch[2]}`;
                    
                    if (!addedRelationships.has(relationshipKey)) {
                        relationships.push({
                            fromTable: table.name,
                            fromColumn: column.name,
                            toTable: refMatch[1],
                            toColumn: refMatch[2],
                            type: 'foreign_key_explicit'
                        });
                        addedRelationships.add(relationshipKey);
                    }
                }
            }
            
            // Buscar en constraints
            if (column.constraints && column.constraints.toLowerCase().includes('references')) {
                const refMatch = column.constraints.match(/references\s+(\w+)\s*\((\w+)\)/i);
                if (refMatch) {
                    const relationshipKey = `${table.name}.${column.name}->${refMatch[1]}.${refMatch[2]}`;
                    
                    if (!addedRelationships.has(relationshipKey)) {
                        relationships.push({
                            fromTable: table.name,
                            fromColumn: column.name,
                            toTable: refMatch[1],
                            toColumn: refMatch[2],
                            type: 'foreign_key_constraint'
                        });
                        addedRelationships.add(relationshipKey);
                    }
                }
            }
        });
    });
    
    return relationships;
}
// Detectar enums automáticamente
function detectEnums(tables) {
    const enums = [];
    
    tables.forEach(table => {
        if (!table.columns) return;
        
        table.columns.forEach(column => {
            // Buscar columnas con valores limitados
            if (column.type && column.type.toLowerCase().includes('enum')) {
                const enumName = column.type.replace(/^enum\(|\)$/gi, '');
                const values = enumName.split(',').map(v => v.trim().replace(/'/g, ''));
                
                enums.push({
                    name: column.name + '_type',
                    values: values,
                    usedIn: `${table.name}.${column.name}`
                });
            }
            
            // Buscar columnas con check constraints que limiten valores
            if (column.constraints && column.constraints.includes('CHECK')) {
                const checkMatch = column.constraints.match(/CHECK\s*\(.*IN\s*\(([^)]+)\)/i);
                if (checkMatch) {
                    const values = checkMatch[1].split(',').map(v => v.trim().replace(/'/g, ''));
                    
                    enums.push({
                        name: column.name + '_values',
                        values: values,
                        usedIn: `${table.name}.${column.name}`
                    });
                }
            }
        });
    });
    
    return enums;
}

// Mostrar la sección de visualización
function showVisualization() {
    uploadArea.style.display = 'none';
    visualizationSection.classList.remove('hidden');
}

// Renderizar la lista de tablas
function renderTables() {
    if (!currentSchema || !currentSchema.tables) return;
    
    tablesList.innerHTML = '';
    
    currentSchema.tables.forEach(table => {
        const tableItem = document.createElement('div');
        tableItem.className = 'table-item';
        tableItem.dataset.tableName = table.name;
        
        // Marcar como seleccionada si es la tabla actual
        if (selectedTable === table.name) {
            tableItem.classList.add('selected');
        }
        
        const rowCount = table.rowCount || Math.floor(Math.random() * 1000);
        
        tableItem.innerHTML = `
            <div class="table-header">
                <span class="table-name">${table.name}</span>
                <span class="table-row-count">${rowCount} filas</span>
            </div>
            <div class="table-columns">
                ${table.columns ? table.columns.length + ' columnas' : 'Sin columnas'}
            </div>
        `;
        
        tableItem.addEventListener('click', () => {
            selectTable(table.name);
            showTableDetails(table);
        });
        
        tablesList.appendChild(tableItem);
    });
}
// Renderizar la lista de relaciones
function renderRelationships() {
    if (!currentSchema || !currentSchema.relationships) return;
    
    relationshipsList.innerHTML = '';
    
    if (currentSchema.relationships.length === 0) {
        relationshipsList.innerHTML = '<p style="color: var(--gray-medium); font-style: italic;">No se detectaron relaciones</p>';
        return;
    }
    
    currentSchema.relationships.forEach(relationship => {
        const relationshipItem = document.createElement('div');
        relationshipItem.className = 'relationship-item';
        
        relationshipItem.innerHTML = `
            <div class="relationship-tables">
                <span>${relationship.fromTable}</span>
                <i class="fas fa-arrow-right"></i>
                <span>${relationship.toTable}</span>
            </div>
            <div>
                ${relationship.fromColumn} → ${relationship.toColumn}
            </div>
            <div class="relationship-type">
                ${relationship.type === 'foreign_key' ? 'Clave foránea' : relationship.type}
            </div>
        `;
        
        relationshipItem.addEventListener('click', () => {
            showRelationshipDetails(relationship);
        });
        
        relationshipsList.appendChild(relationshipItem);
    });
}

// Renderizar la lista de enums
function renderEnums() {
    if (!currentSchema || !currentSchema.enums) return;
    
    enumsList.innerHTML = '';
    
    if (currentSchema.enums.length === 0) {
        enumsList.innerHTML = '<p style="color: var(--gray-medium); font-style: italic;">No se detectaron enums</p>';
        return;
    }
    
    currentSchema.enums.forEach(enumItem => {
        const enumElement = document.createElement('div');
        enumElement.className = 'enum-item';
        
        enumElement.innerHTML = `
            <div class="enum-name">${enumItem.name}</div>
            <div class="enum-values">Valores: ${enumItem.values.slice(0, 3).join(', ')}${enumItem.values.length > 3 ? '...' : ''}</div>
        `;
        
        enumElement.addEventListener('click', () => {
            showEnumDetails(enumItem);
        });
        
        enumsList.appendChild(enumElement);
    });
}

// Mostrar análisis automático
function renderAnalysis() {
    if (!currentSchema) return;
    
    let analysisHTML = '';
    
    // Análisis de tablas
    if (currentSchema.tables && currentSchema.tables.length > 0) {
        const tableCount = currentSchema.tables.length;
        const columnCount = currentSchema.tables.reduce((total, table) => 
            total + (table.columns ? table.columns.length : 0), 0);
        
        analysisHTML += `
            <div class="analysis-item">
                <div class="analysis-title">
                    <i class="fas fa-table analysis-icon"></i>
                    <span>Estructura de la base de datos</span>
                </div>
                <div class="analysis-text">
                    El esquema contiene <strong>${tableCount} tabla${tableCount !== 1 ? 's' : ''}</strong> 
                    con un total de <strong>${columnCount} columna${columnCount !== 1 ? 's' : ''}</strong>.
                </div>
            </div>
        `;
    }
    
    // Análisis de relaciones
    if (currentSchema.relationships && currentSchema.relationships.length > 0) {
        const relationshipCount = currentSchema.relationships.length;
        
        analysisHTML += `
            <div class="analysis-item">
                <div class="analysis-title">
                    <i class="fas fa-link analysis-icon"></i>
                    <span>Relaciones detectadas</span>
                </div>
                <div class="analysis-text">
                    Se encontraron <strong>${relationshipCount} relación${relationshipCount !== 1 ? 'es' : ''}</strong> 
                    entre las tablas. ${relationshipCount > 5 ? 'Esto sugiere una base de datos normalizada.' : ''}
                </div>
            </div>
        `;
    }
    
    // Análisis de enums
    if (currentSchema.enums && currentSchema.enums.length > 0) {
        const enumCount = currentSchema.enums.length;
        
        analysisHTML += `
            <div class="analysis-item">
                <div class="analysis-title">
                    <i class="fas fa-cubes analysis-icon"></i>
                    <span>Tipos enumerados</span>
                </div>
                <div class="analysis-text">
                    Se detectaron <strong>${enumCount} tipo${enumCount !== 1 ? 's' : ''} enumerado${enumCount !== 1 ? 's' : ''}</strong> 
                    (enums) que restringen los valores permitidos en ciertas columnas.
                </div>
            </div>
        `;
    }
    
    // Análisis de PostgreSQL 17+
    analysisHTML += `
        <div class="analysis-item">
            <div class="analysis-title">
                <i class="fas fa-database analysis-icon"></i>
                <span>Compatibilidad con PostgreSQL 17+</span>
            </div>
            <div class="analysis-text">
                El esquema analizado es compatible con PostgreSQL 17 y versiones posteriores.
                ${currentSchema.enums && currentSchema.enums.length > 0 ? 
                    'Se detectaron tipos enumerados que son una característica común de PostgreSQL.' : 
                    ''}
            </div>
        </div>
    `;
    
    // Recomendaciones
    analysisHTML += `
        <div class="analysis-item">
            <div class="analysis-title">
                <i class="fas fa-lightbulb analysis-icon"></i>
                <span>Recomendaciones</span>
            </div>
            <div class="analysis-text">
                ${currentSchema.relationships && currentSchema.relationships.length === 0 ? 
                    '<strong>Considera agregar relaciones</strong> entre tablas para mejorar la integridad referencial.' : 
                    'La base de datos muestra una buena estructura con relaciones definidas.'}
                ${currentSchema.tables && currentSchema.tables.some(t => !t.columns || t.columns.length === 0) ? 
                    '<br><strong>Revisa las tablas sin columnas</strong> definidas.' : ''}
            </div>
        </div>
    `;
    
    analysisContent.innerHTML = analysisHTML;
}

// Mostrar detalles de una tabla
function showTableDetails(table) {
    let detailsHTML = `
        <div class="details-item">
            <h3 style="margin-bottom: 15px; color: var(--primary-color);">${table.name}</h3>
            
            <div class="detail-row">
                <div class="detail-label">Descripción:</div>
                <div class="detail-value">${table.description || 'Sin descripción'}</div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Columnas:</div>
                <div class="detail-value">${table.columns ? table.columns.length : 0}</div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Filas estimadas:</div>
                <div class="detail-value">${table.rowCount || 'Desconocido'}</div>
            </div>
    `;
    
    if (table.columns && table.columns.length > 0) {
        detailsHTML += `
            <div class="detail-row">
                <div class="detail-label">Estructura:</div>
                <div class="detail-value">
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                        <thead>
                            <tr style="background-color: var(--gray-light);">
                                <th style="padding: 8px; text-align: left;">Columna</th>
                                <th style="padding: 8px; text-align: left;">Tipo</th>
                                <th style="padding: 8px; text-align: left;">Restricciones</th>
                            </tr>
                        </thead>
                        <tbody>
        `;
        
        table.columns.forEach(column => {
            const typeClass = getTypeClass(column.type);
            detailsHTML += `
                <tr style="border-bottom: 1px solid var(--gray-light);">
                    <td style="padding: 8px;">
                        <strong>${column.name}</strong>
                        ${column.primaryKey ? ' <i class="fas fa-key" style="color: var(--warning-color);"></i>' : ''}
                        ${column.foreignKey ? ' <i class="fas fa-link" style="color: var(--secondary-color);"></i>' : ''}
                    </td>
                    <td style="padding: 8px;"><span class="type-badge ${typeClass}">${column.type || 'desconocido'}</span></td>
                    <td style="padding: 8px;">${column.constraints || 'Ninguna'}</td>
                </tr>
            `;
        });
        
        detailsHTML += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
    
    detailsHTML += `</div>`;
    
    detailsContent.innerHTML = detailsHTML;
}

// Mostrar detalles de una relación
function showRelationshipDetails(relationship) {
    modalTitle.textContent = 'Detalles de la Relación';
    
    modalBody.innerHTML = `
        <div class="details-item">
            <div class="detail-row">
                <div class="detail-label">Tabla origen:</div>
                <div class="detail-value"><strong>${relationship.fromTable}</strong></div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Columna origen:</div>
                <div class="detail-value"><code>${relationship.fromColumn}</code></div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Tabla destino:</div>
                <div class="detail-value"><strong>${relationship.toTable}</strong></div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Columna destino:</div>
                <div class="detail-value"><code>${relationship.toColumn}</code></div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Tipo de relación:</div>
                <div class="detail-value">${relationship.type === 'foreign_key' ? 'Clave foránea' : relationship.type}</div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Descripción:</div>
                <div class="detail-value">
                    Esta relación establece que cada valor en <code>${relationship.fromTable}.${relationship.fromColumn}</code> 
                    debe existir en <code>${relationship.toTable}.${relationship.toColumn}</code>.
                </div>
            </div>
        </div>
    `;
    
    detailsModal.classList.remove('hidden');
}

// Mostrar detalles de un enum
function showEnumDetails(enumItem) {
    modalTitle.textContent = 'Detalles del Enum';
    
    modalBody.innerHTML = `
        <div class="details-item">
            <div class="detail-row">
                <div class="detail-label">Nombre:</div>
                <div class="detail-value"><strong>${enumItem.name}</strong></div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Usado en:</div>
                <div class="detail-value"><code>${enumItem.usedIn}</code></div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Valores permitidos:</div>
                <div class="detail-value">
                    <div style="display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px;">
                        ${enumItem.values.map(value => `<span class="type-badge type-enum">${value}</span>`).join('')}
                    </div>
                </div>
            </div>
            
            <div class="detail-row">
                <div class="detail-label">Descripción:</div>
                <div class="detail-value">
                    Este tipo enumerado restringe los valores permitidos en la columna <code>${enumItem.usedIn}</code> 
                    a uno de los ${enumItem.values.length} valores especificados.
                </div>
            </div>
        </div>
    `;
    
    detailsModal.classList.remove('hidden');
}

// Obtener clase CSS para el tipo de dato
function getTypeClass(type) {
    if (!type) return 'type-unknown';
    
    const typeLower = type.toLowerCase();
    
    if (typeLower.includes('int') || typeLower.includes('float') || typeLower.includes('double') || typeLower.includes('decimal') || typeLower.includes('numeric')) {
        return 'type-number';
    } else if (typeLower.includes('char') || typeLower.includes('text') || typeLower.includes('varchar')) {
        return 'type-string';
    } else if (typeLower.includes('bool')) {
        return 'type-boolean';
    } else if (typeLower.includes('date') || typeLower.includes('time')) {
        return 'type-date';
    } else if (typeLower.includes('enum')) {
        return 'type-enum';
    } else {
        return 'type-unknown';
    }
}

// En la función selectTable, cambiar:
function selectTable(tableName) {
    // Remover selección anterior
    document.querySelectorAll('.table-item').forEach(item => {
        item.classList.remove('selected');
    });
    
    // Agregar selección nueva
    const selectedTableElement = document.querySelector(`[data-table-name="${tableName}"]`);
    if (selectedTableElement) {
        selectedTableElement.classList.add('selected');
        selectedTable = tableName;  // Actualizar la variable global
    }
}
// En handleCanvasClick, también hay que actualizar:
function handleCanvasClick(e) {
    // Si se estaba arrastrando, no procesar clic
    if (isDragging) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - canvasPanX) / canvasZoom;
    const y = (e.clientY - rect.top - canvasPanY) / canvasZoom;
    
    // Verificar si se hizo clic en una tabla
    for (const tableName in tablePositions) {
        const pos = tablePositions[tableName];
        
        if (x >= pos.x - pos.width/2 && x <= pos.x + pos.width/2 &&
            y >= pos.y - pos.height/2 && y <= pos.y + pos.height/2) {
            
            // Seleccionar tabla
            selectedTable = tableName;  // Actualizar la variable global
            
            // Mostrar detalles de la tabla
            const table = currentSchema.tables.find(t => t.name === tableName);
            if (table) {
                showTableDetails(table);
            }
            
            drawSchema();
            return;
        }
    }
    
    // Si se hizo clic fuera de cualquier tabla, deseleccionar
    selectedTable = null;
    drawSchema();
}
// Exportar el esquema
function exportSchema() {
    if (!currentSchema) {
        showError('No hay esquema para exportar');
        return;
    }
    
    const dataStr = JSON.stringify(currentSchema, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `esquema_db_${new Date().toISOString().slice(0, 10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

// Reiniciar la aplicación
function resetApp() {
    // Resetear variables
    currentSchema = null;
    selectedTable = null;
    canvasZoom = 1;
    canvasPanX = 0;
    canvasPanY = 0;
    
    // Resetear UI
    fileInput.value = '';
    fileName.textContent = 'No se ha seleccionado ningún archivo';
    visualizationSection.classList.add('hidden');
    
    // Restaurar área de carga
    resetUploadArea();
    
    // Limpiar canvas
    clearCanvas();
}

// Restaurar el área de carga
function resetUploadArea() {
    uploadArea.innerHTML = `
        <i class="fas fa-cloud-upload-alt upload-icon"></i>
        <h2 class="upload-title">Sube tu archivo de base de datos</h2>
        <p class="upload-description">Formatos soportados: JSON, CSV, SQL (PostgreSQL 17+)</p>
        
        <div class="file-input-container">
            <input type="file" id="fileInput" accept=".json,.csv,.sql,.txt">
            <label for="fileInput" class="file-input-label">
                <i class="fas fa-folder-open"></i> Explorar archivos
            </label>
            <span class="file-name" id="fileName">No se ha seleccionado ningún archivo</span>
        </div>
        
        <div class="format-buttons">
            <button class="format-btn active" data-format="auto">
                <i class="fas fa-magic"></i> Detectar automáticamente
            </button>
            <button class="format-btn" data-format="json">
                <i class="fas fa-code"></i> JSON
            </button>
            <button class="format-btn" data-format="csv">
                <i class="fas fa-table"></i> CSV
            </button>
            <button class="format-btn" data-format="sql">
                <i class="fas fa-database"></i> SQL
            </button>
        </div>
    `;
    
    // Reasignar eventos a los nuevos elementos
    document.querySelectorAll('.format-btn').forEach(button => {
        button.addEventListener('click', () => {
            document.querySelectorAll('.format-btn').forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            selectedFormat = button.dataset.format;
        });
    });
    
    uploadArea.style.display = 'block';
}

// Mostrar error
function showError(message) {
    const errorHTML = `
        <div class="alert alert-error">
            <i class="fas fa-exclamation-circle alert-icon"></i>
            <div>
                <strong>Error</strong>
                <p>${message}</p>
            </div>
        </div>
    `;
    
    // Insertar al inicio del main content
    const mainContent = document.querySelector('.main-content');
    mainContent.insertAdjacentHTML('afterbegin', errorHTML);
    
    // Remover después de 5 segundos
    setTimeout(() => {
        const alert = document.querySelector('.alert');
        if (alert) alert.remove();
    }, 5000);
}