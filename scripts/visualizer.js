// Variables para el canvas
let canvas, ctx;
let tablePositions = {};
let selectedElement = null;
let animationId = null;

// Inicializar canvas
function initCanvas() {
    canvas = document.getElementById('schemaCanvas');
    ctx = canvas.getContext('2d');
    
    // Ajustar tamaño del canvas
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Eventos del canvas
    canvas.addEventListener('mousedown', handleCanvasMouseDown);
    canvas.addEventListener('mousemove', handleCanvasMouseMove);
    canvas.addEventListener('mouseup', handleCanvasMouseUp);
    canvas.addEventListener('wheel', handleCanvasWheel);
    canvas.addEventListener('click', handleCanvasClick);
    
    // Inicializar posiciones de las tablas
    initTablePositions();
}

// Ajustar tamaño del canvas
function resizeCanvas() {
    if (!canvas || !canvas.parentElement) {
        console.log('Canvas o contenedor no encontrado');
        return;
    }
    
    const container = canvas.parentElement;
    const oldWidth = canvas.width;
    const oldHeight = canvas.height;
    
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    
    console.log(`Canvas redimensionado: ${oldWidth}x${oldHeight} -> ${canvas.width}x${canvas.height}`);
    
    // Si el canvas cambió de tamaño, necesitamos reinicializar las posiciones
    if (oldWidth !== canvas.width || oldHeight !== canvas.height) {
        if (currentSchema && currentSchema.tables && currentSchema.tables.length > 0) {
            initTablePositions();
        }
    }
    
    // Redibujar si hay un esquema
    if (currentSchema) {
        drawSchema();
    }
}
// Inicializar posiciones de las tablas
function initTablePositions() {
    tablePositions = {};
    
    if (!currentSchema || !currentSchema.tables) {
        console.log('No hay esquema o tablas para inicializar posiciones');
        return;
    }
    
    console.log('Inicializando posiciones para', currentSchema.tables.length, 'tablas');
    
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(canvas.width, canvas.height) * 0.3;
    
    // Distribuir las tablas en un círculo
    currentSchema.tables.forEach((table, index) => {
        const angle = (index / currentSchema.tables.length) * 2 * Math.PI;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        
        tablePositions[table.name] = {
            x: x,
            y: y,
            width: 180,
            height: 100,
            dragging: false
        };
        
        console.log(`Tabla ${table.name}: x=${x}, y=${y}`);
    });
    
    console.log('Posiciones inicializadas:', tablePositions);
}

// Dibujar el esquema completo
function drawSchema() {
    if (!ctx || !currentSchema) {
        console.log('No hay contexto de canvas o esquema');
        return;
    }
    
    console.log('Dibujando esquema...');
    console.log('Tablas:', currentSchema.tables ? currentSchema.tables.length : 0);
    console.log('Relaciones:', currentSchema.relationships ? currentSchema.relationships.length : 0);
    
    // Limpiar canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Aplicar zoom y pan
    ctx.save();
    ctx.translate(canvasPanX, canvasPanY);
    ctx.scale(canvasZoom, canvasZoom);
    
    // Dibujar relaciones primero (para que queden detrás de las tablas)
    if (currentSchema.relationships && currentSchema.relationships.length > 0) {
        console.log('Dibujando relaciones');
        drawRelationships();
    } else {
        console.log('No hay relaciones para dibujar');
    }
    
    // Dibujar tablas
    if (currentSchema.tables && currentSchema.tables.length > 0) {
        console.log('Dibujando tablas');
        console.log('Posiciones de tablas:', Object.keys(tablePositions).length);
        drawTables();
    } else {
        console.log('No hay tablas para dibujar');
    }
    
    // Dibujar elemento seleccionado (resaltado)
    if (selectedElement) {
        console.log('Dibujando elemento seleccionado:', selectedElement);
        drawSelectedElement();
    }
    
    ctx.restore();
    
    // Dibujar información de zoom
    drawZoomInfo();
}

// Dibujar las tablas
function drawTables() {
    currentSchema.tables.forEach(table => {
        const pos = tablePositions[table.name];
        if (!pos) return;
        
        // Dibujar tabla
        drawTable(table, pos.x, pos.y, pos.width, pos.height);
    });
}

// Dibujar una tabla individual
function drawTable(table, x, y, width, height) {
    // Verificar si la tabla está seleccionada
    const isSelected = selectedElement && selectedElement.type === 'table' && selectedElement.name === table.name;
    
    // Fondo de la tabla
    ctx.fillStyle = isSelected ? '#e3f2fd' : '#ffffff';
    ctx.strokeStyle = isSelected ? '#2196f3' : '#4a6fa5';
    ctx.lineWidth = isSelected ? 3 : 2;
    
    // Dibujar rectángulo redondeado
    roundedRect(ctx, x - width/2, y - height/2, width, height, 8);
    ctx.fill();
    ctx.stroke();
    
    // Sombra para efecto de profundidad
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    
    // Encabezado de la tabla
    ctx.fillStyle = isSelected ? '#2196f3' : '#4a6fa5';
    ctx.fillRect(x - width/2, y - height/2, width, 30);
    
    // Restaurar sombra
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Nombre de la tabla
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(table.name, x, y - height/2 + 15);
    
    // Información de la tabla
    ctx.fillStyle = '#333333';
    ctx.font = '12px Poppins, sans-serif';
    ctx.textAlign = 'center';
    
    const columnCount = table.columns ? table.columns.length : 0;
    const infoText = `${columnCount} columna${columnCount !== 1 ? 's' : ''}`;
    ctx.fillText(infoText, x, y - height/2 + 45);
    
    // Dibujar icono según el tipo de tabla
    ctx.fillStyle = '#666666';
    ctx.font = '16px "Font Awesome 6 Free"';
    ctx.textAlign = 'center';
    ctx.fillText('', x, y - height/2 + 65); // Icono de tabla
    
    // Si tiene claves primarias, mostrar icono de llave
    if (table.columns && table.columns.some(col => col.primaryKey)) {
        ctx.fillStyle = '#ff9800';
        ctx.font = '14px "Font Awesome 6 Free"';
        ctx.fillText('', x + width/2 - 15, y - height/2 + 15); // Icono de llave
    }
}

// Dibujar relaciones entre tablas
function drawRelationships() {
    currentSchema.relationships.forEach(relationship => {
        const fromPos = tablePositions[relationship.fromTable];
        const toPos = tablePositions[relationship.toTable];
        
        if (!fromPos || !toPos) return;
        
        // Verificar si la relación está seleccionada
        const isSelected = selectedElement && selectedElement.type === 'relationship' && 
                          selectedElement.fromTable === relationship.fromTable &&
                          selectedElement.toTable === relationship.toTable;
        
        drawRelationship(fromPos, toPos, relationship.type, isSelected);
    });
}

// Dibujar una relación individual
function drawRelationship(fromPos, toPos, type, isSelected) {
    const fromX = fromPos.x;
    const fromY = fromPos.y;
    const toX = toPos.x;
    const toY = toPos.y;
    
    // Color y estilo según el tipo de relación
    let color, lineWidth, dashPattern;
    
    if (type === 'foreign_key') {
        color = isSelected ? '#2196f3' : '#6b8cbc';
        lineWidth = isSelected ? 3 : 2;
        dashPattern = [];
    } else {
        color = isSelected ? '#ff9800' : '#ff7e5f';
        lineWidth = isSelected ? 3 : 2;
        dashPattern = [5, 5];
    }
    
    // Calcular punto de conexión en el borde de las tablas
    const fromEdge = getEdgePoint(fromX, fromY, fromPos.width, fromPos.height, toX, toY);
    const toEdge = getEdgePoint(toX, toY, toPos.width, toPos.height, fromX, fromY);
    
    // Dibujar línea
    ctx.beginPath();
    ctx.moveTo(fromEdge.x, fromEdge.y);
    ctx.lineTo(toEdge.x, toEdge.y);
    
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    
    if (dashPattern.length > 0) {
        ctx.setLineDash(dashPattern);
    } else {
        ctx.setLineDash([]);
    }
    
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Dibujar flecha para indicar dirección
    drawArrow(fromEdge.x, fromEdge.y, toEdge.x, toEdge.y, color);
}

// Obtener punto en el borde de un rectángulo para conectar con otro punto
function getEdgePoint(rectX, rectY, width, height, targetX, targetY) {
    // Calcular ángulo desde el centro del rectángulo al punto objetivo
    const angle = Math.atan2(targetY - rectY, targetX - rectX);
    
    // Calcular intersección con el borde del rectángulo
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    
    // Determinar en qué borde intersecta
    const tanAngle = Math.abs(Math.tan(angle));
    
    if (Math.abs(Math.cos(angle)) * halfWidth > Math.abs(Math.sin(angle)) * halfHeight) {
        // Intersecta con borde izquierdo o derecho
        const x = rectX + (Math.cos(angle) > 0 ? halfWidth : -halfWidth);
        const y = rectY + Math.tan(angle) * (x - rectX);
        return { x, y };
    } else {
        // Intersecta con borde superior o inferior
        const y = rectY + (Math.sin(angle) > 0 ? halfHeight : -halfHeight);
        const x = rectX + (y - rectY) / Math.tan(angle);
        return { x, y };
    }
}

// Dibujar una flecha
function drawArrow(fromX, fromY, toX, toY, color) {
    // Calcular ángulo de la flecha
    const angle = Math.atan2(toY - fromY, toX - fromX);
    
    // Longitud de la flecha
    const arrowLength = 15;
    
    // Punto donde termina la línea y comienza la flecha
    const endX = toX - Math.cos(angle) * 10;
    const endY = toY - Math.sin(angle) * 10;
    
    // Dibujar cabeza de la flecha
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(angle);
    
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-arrowLength, arrowLength / 2);
    ctx.lineTo(-arrowLength, -arrowLength / 2);
    ctx.closePath();
    
    ctx.fillStyle = color;
    ctx.fill();
    
    ctx.restore();
}

// Dibujar rectángulo redondeado
function roundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

// Dibujar elemento seleccionado (resaltado)
function drawSelectedElement() {
    if (!selectedElement) return;
    
    if (selectedElement.type === 'table') {
        const pos = tablePositions[selectedElement.name];
        if (!pos) return;
        
        // Resaltar tabla con un borde más grueso y sombra
        ctx.save();
        
        ctx.shadowColor = 'rgba(33, 150, 243, 0.5)';
        ctx.shadowBlur = 15;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        
        ctx.strokeStyle = '#2196f3';
        ctx.lineWidth = 4;
        
        roundedRect(ctx, pos.x - pos.width/2, pos.y - pos.height/2, pos.width, pos.height, 8);
        ctx.stroke();
        
        ctx.restore();
    }
}

// Dibujar información de zoom
function drawZoomInfo() {
    ctx.save();
    
    // Fondo semitransparente
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(10, 10, 120, 40);
    
    // Borde
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 120, 40);
    
    // Texto
    ctx.fillStyle = '#333333';
    ctx.font = '12px Poppins, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    
    const zoomPercent = Math.round(canvasZoom * 100);
    ctx.fillText(`Zoom: ${zoomPercent}%`, 20, 20);
    ctx.fillText(`Pan: (${Math.round(canvasPanX)}, ${Math.round(canvasPanY)})`, 20, 35);
    
    ctx.restore();
}

// Ajustar zoom
function adjustZoom(factor) {
    const oldZoom = canvasZoom;
    canvasZoom *= factor;
    
    // Limitar zoom mínimo y máximo
    canvasZoom = Math.max(0.1, Math.min(5, canvasZoom));
    
    // Ajustar pan para zoom alrededor del centro
    if (factor !== 1) {
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        
        canvasPanX = centerX - (centerX - canvasPanX) * (canvasZoom / oldZoom);
        canvasPanY = centerY - (centerY - canvasPanY) * (canvasZoom / oldZoom);
    }
    
    drawSchema();
}

// Centrar canvas
function centerCanvas() {
    canvasPanX = 0;
    canvasPanY = 0;
    canvasZoom = 1;
    drawSchema();
}

// Auto layout de las tablas
function autoLayout() {
    if (!currentSchema || !currentSchema.tables) return;
    
    // Usar un layout de fuerza (force-directed) simple
    const nodes = currentSchema.tables.map(table => ({
        id: table.name,
        x: tablePositions[table.name] ? tablePositions[table.name].x : Math.random() * canvas.width,
        y: tablePositions[table.name] ? tablePositions[table.name].y : Math.random() * canvas.height,
        width: 180,
        height: 100
    }));
    
    const links = currentSchema.relationships ? currentSchema.relationships.map(rel => ({
        source: rel.fromTable,
        target: rel.toTable
    })) : [];
    
    // Parar animación anterior si existe
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    
    // Ejecutar simulación de fuerza
    runForceLayout(nodes, links);
}

// Ejecutar layout de fuerza
function runForceLayout(nodes, links) {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const strength = 0.1;
    const repulsion = 300;
    const attraction = 0.1;
    
    let iteration = 0;
    const maxIterations = 100;
    
    function animate() {
        // Calcular fuerzas de repulsión entre nodos
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const dx = nodes[i].x - nodes[j].x;
                const dy = nodes[i].y - nodes[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy) || 1;
                
                // Fuerza de repulsión
                const force = repulsion / (distance * distance);
                
                nodes[i].x += (dx / distance) * force * strength;
                nodes[i].y += (dy / distance) * force * strength;
                nodes[j].x -= (dx / distance) * force * strength;
                nodes[j].y -= (dy / distance) * force * strength;
            }
        }
        
        // Calcular fuerzas de atracción entre nodos conectados
        for (const link of links) {
            const source = nodes.find(n => n.id === link.source);
            const target = nodes.find(n => n.id === link.target);
            
            if (source && target) {
                const dx = target.x - source.x;
                const dy = target.y - source.y;
                const distance = Math.sqrt(dx * dx + dy * dy) || 1;
                
                // Fuerza de atracción
                const force = distance * attraction;
                
                source.x += (dx / distance) * force * strength;
                source.y += (dy / distance) * force * strength;
                target.x -= (dx / distance) * force * strength;
                target.y -= (dy / distance) * force * strength;
            }
        }
        
        // Atraer hacia el centro
        for (const node of nodes) {
            const dx = centerX - node.x;
            const dy = centerY - node.y;
            const distance = Math.sqrt(dx * dx + dy * dy) || 1;
            
            node.x += dx * 0.01;
            node.y += dy * 0.01;
        }
        
        // Actualizar posiciones en tablePositions
        for (const node of nodes) {
            if (tablePositions[node.id]) {
                tablePositions[node.id].x = node.x;
                tablePositions[node.id].y = node.y;
            }
        }
        
        // Redibujar
        drawSchema();
        
        // Continuar animación si no hemos alcanzado el máximo de iteraciones
        iteration++;
        if (iteration < maxIterations) {
            animationId = requestAnimationFrame(animate);
        }
    }
    
    animate();
}

// Limpiar canvas
function clearCanvas() {
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// Eventos del canvas
function handleCanvasMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - canvasPanX) / canvasZoom;
    const y = (e.clientY - rect.top - canvasPanY) / canvasZoom;
    
    // Verificar si se hizo clic en una tabla
    for (const tableName in tablePositions) {
        const pos = tablePositions[tableName];
        
        if (x >= pos.x - pos.width/2 && x <= pos.x + pos.width/2 &&
            y >= pos.y - pos.height/2 && y <= pos.y + pos.height/2) {
            
            // Iniciar arrastre
            pos.dragging = true;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            isDragging = true;
            
            // Seleccionar tabla
            selectedElement = { type: 'table', name: tableName };
            
            // Mostrar detalles de la tabla
            const table = currentSchema.tables.find(t => t.name === tableName);
            if (table) {
                showTableDetails(table);
            }
            
            return;
        }
    }
    
    // Si no se hizo clic en una tabla, iniciar pan
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
}

function handleCanvasMouseMove(e) {
    if (!isDragging) return;
    
    const deltaX = e.clientX - dragStartX;
    const deltaY = e.clientY - dragStartY;
    
    // Verificar si se está arrastrando una tabla
    let tableDragged = false;
    for (const tableName in tablePositions) {
        const pos = tablePositions[tableName];
        if (pos.dragging) {
            pos.x += deltaX / canvasZoom;
            pos.y += deltaY / canvasZoom;
            tableDragged = true;
            break;
        }
    }
    
    // Si no se arrastra una tabla, hacer pan del canvas
    if (!tableDragged) {
        canvasPanX += deltaX;
        canvasPanY += deltaY;
    }
    
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    
    drawSchema();
}

function handleCanvasMouseUp() {
    isDragging = false;
    
    // Detener arrastre de todas las tablas
    for (const tableName in tablePositions) {
        tablePositions[tableName].dragging = false;
    }
}

function handleCanvasWheel(e) {
    e.preventDefault();
    
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    adjustZoom(zoomFactor);
}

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
            selectedElement = { type: 'table', name: tableName };
            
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
    selectedElement = null;
    drawSchema();
}