// Analizador de archivos JSON
function parseJSON(content) {
    try {
        const data = JSON.parse(content);
        
        // Si es un esquema de base de datos en formato específico
        if (data.database || data.schema || data.tables) {
            return parseJSONSchema(data);
        }
        
        // Si es un array de objetos (posiblemente datos de tabla)
        if (Array.isArray(data) && data.length > 0) {
            return parseJSONData(data);
        }
        
        // Si es un objeto simple
        if (typeof data === 'object') {
            return parseJSONObject(data);
        }
        
        throw new Error('Formato JSON no reconocido');
        
    } catch (error) {
        throw new Error(`Error al parsear JSON: ${error.message}`);
    }
}

// Parsear un esquema JSON estructurado
function parseJSONSchema(data) {
    const tables = [];
    
    // Extraer tablas del esquema
    if (data.tables && Array.isArray(data.tables)) {
        data.tables.forEach(table => {
            tables.push({
                name: table.name || 'tabla_sin_nombre',
                description: table.description || '',
                columns: table.columns || [],
                rowCount: table.rowCount || 0
            });
        });
    } else if (data.database && data.database.tables) {
        // Formato alternativo
        Object.keys(data.database.tables).forEach(tableName => {
            const table = data.database.tables[tableName];
            tables.push({
                name: tableName,
                description: table.description || '',
                columns: table.columns || [],
                rowCount: table.rowCount || 0
            });
        });
    }
    
    return {
        tables: tables,
        relationships: data.relationships || [],
        enums: data.enums || []
    };
}

// Parsear datos JSON (array de objetos) para inferir estructura
function parseJSONData(dataArray) {
    if (!Array.isArray(dataArray) || dataArray.length === 0) {
        return { tables: [] };
    }
    
    // Tomar el primer objeto como referencia
    const firstItem = dataArray[0];
    const columns = [];
    
    // Inferir columnas de las propiedades del objeto
    Object.keys(firstItem).forEach(key => {
        const value = firstItem[key];
        let type = inferType(value);
        
        columns.push({
            name: key,
            type: type,
            sampleValue: value
        });
    });
    
    // Crear una tabla con los datos inferidos
    const table = {
        name: 'datos_json',
        description: 'Tabla inferida a partir de datos JSON',
        columns: columns,
        rowCount: dataArray.length
    };
    
    return {
        tables: [table],
        relationships: [],
        enums: []
    };
}

// Parsear un objeto JSON simple
function parseJSONObject(obj) {
    const tables = [];
    const columns = [];
    
    // Crear una tabla con las propiedades del objeto
    Object.keys(obj).forEach(key => {
        const value = obj[key];
        let type = inferType(value);
        
        columns.push({
            name: key,
            type: type,
            sampleValue: value
        });
    });
    
    tables.push({
        name: 'objeto_json',
        description: 'Tabla inferida a partir de objeto JSON',
        columns: columns,
        rowCount: 1
    });
    
    return {
        tables: tables,
        relationships: [],
        enums: []
    };
}

// Analizador de archivos CSV
function parseCSV(content) {
    try {
        const lines = content.split('\n').filter(line => line.trim() !== '');
        
        if (lines.length < 2) {
            throw new Error('El CSV debe tener al menos una fila de encabezados y una fila de datos');
        }
        
        // Obtener encabezados
        const headers = lines[0].split(',').map(h => h.trim());
        
        // Obtener datos
        const dataLines = lines.slice(1);
        const data = dataLines.map(line => {
            const values = parseCSVLine(line);
            const obj = {};
            headers.forEach((header, index) => {
                obj[header] = values[index] || '';
            });
            return obj;
        });
        
        // Inferir tipos de datos de la primera fila
        const firstRow = data[0] || {};
        const columns = [];
        
        headers.forEach(header => {
            const value = firstRow[header];
            let type = inferType(value);
            
            columns.push({
                name: header,
                type: type,
                sampleValue: value
            });
        });
        
        // Crear tabla
        const table = {
            name: 'datos_csv',
            description: 'Tabla inferida a partir de datos CSV',
            columns: columns,
            rowCount: data.length
        };
        
        return {
            tables: [table],
            relationships: [],
            enums: []
        };
        
    } catch (error) {
        throw new Error(`Error al parsear CSV: ${error.message}`);
    }
}

// Función auxiliar para parsear líneas CSV (maneja comas dentro de comillas)
function parseCSVLine(line) {
    const values = [];
    let currentValue = '';
    let insideQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
            insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
            values.push(currentValue.trim());
            currentValue = '';
        } else {
            currentValue += char;
        }
    }
    
    // Agregar el último valor
    values.push(currentValue.trim());
    
    return values;
}

// Analizador de archivos SQL (PostgreSQL) - MEJORADO
function parseSQL(content) {
    try {
        const tables = [];
        const relationships = [];
        const enums = [];
        
        // Limpiar y dividir el contenido SQL
        const sqlStatements = content
            .replace(/--.*$/gm, '') // Remover comentarios de una línea
            .replace(/\/\*[\s\S]*?\*\//g, '') // Remover comentarios multilínea
            .replace(/\\[^\s]*/g, '') // Remover comandos de pg_dump como \connect, \set, etc.
            .split(';') // Dividir por punto y coma
            .map(s => s.trim())
            .filter(s => s.length > 0);
        
        // Procesar cada sentencia SQL
        sqlStatements.forEach(statement => {
            const upperStatement = statement.toUpperCase();
            
            // Detectar CREATE TABLE
            if (upperStatement.includes('CREATE TABLE')) {
                const table = parseCreateTable(statement);
                if (table) tables.push(table);
            }
            
            // Detectar ALTER TABLE (para relaciones)
            else if (upperStatement.includes('ALTER TABLE') && upperStatement.includes('ADD CONSTRAINT') && upperStatement.includes('FOREIGN KEY')) {
                const relationship = parseForeignKey(statement);
                if (relationship) relationships.push(relationship);
            }
            
            // Detectar CREATE TYPE (para enums)
            else if (upperStatement.includes('CREATE TYPE') && upperStatement.includes('AS ENUM')) {
                const enumType = parseEnumType(statement);
                if (enumType) enums.push(enumType);
            }
            
            // Detectar ENUM types definidos explícitamente
            else if (upperStatement.includes('CREATE TYPE') && !upperStatement.includes('AS ENUM')) {
                // Algunos tipos pueden ser enumerados aunque no digan AS ENUM explícitamente
                const enumType = parseNonEnumType(statement);
                if (enumType) enums.push(enumType);
            }
        });
        
        // Detectar relaciones adicionales basadas en nombres de columnas y claves foráneas
        const inferredRelationships = detectSQLRelationships(tables, relationships);
        relationships.push(...inferredRelationships);
        
        // Detectar enums adicionales de columnas con tipos ENUM
        const inferredEnums = detectSQLEnums(tables);
        enums.push(...inferredEnums);
        
        // Extraer nombres de tablas de las relaciones para asegurar consistencia
        const allTableNames = new Set(tables.map(t => t.name));
        relationships.forEach(rel => {
            allTableNames.add(rel.fromTable);
            allTableNames.add(rel.toTable);
        });
        
        return {
            tables: tables,
            relationships: relationships,
            enums: enums
        };
        
    } catch (error) {
        throw new Error(`Error al parsear SQL: ${error.message}`);
    }
}

// Parsear sentencia CREATE TABLE - MEJORADO
function parseCreateTable(sql) {
    // Expresión regular mejorada para extraer el nombre de la tabla (maneja "public." y "IF NOT EXISTS")
    const tableNameMatch = sql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?([\w_]+)/i);
    if (!tableNameMatch) return null;
    
    const tableName = tableNameMatch[1];
    const columns = [];
    let constraints = [];
    
    // Extraer el contenido entre paréntesis
    const contentMatch = sql.match(/\((.*)\)/s);
    if (!contentMatch) return null;
    
    const tableContent = contentMatch[1];
    
    // Dividir por comas, pero evitar dividir dentro de paréntesis (para CHECK constraints)
    const definitions = splitSQLDefinitions(tableContent);
    
    definitions.forEach(def => {
        def = def.trim();
        if (!def) return;
        
        const upperDef = def.toUpperCase();
        
        // Detectar si es una columna o una constraint
        if (upperDef.startsWith('CONSTRAINT') || 
            upperDef.startsWith('PRIMARY KEY') ||
            upperDef.startsWith('FOREIGN KEY') ||
            upperDef.startsWith('UNIQUE') ||
            upperDef.startsWith('CHECK')) {
            
            // Procesar constraints
            constraints.push(def);
            
            // Extraer información de claves foráneas de las constraints
            if (upperDef.includes('FOREIGN KEY')) {
                const fkMatch = def.match(/FOREIGN\s+KEY\s*\(([^)]+)\)\s+REFERENCES\s+(?:public\.)?([\w_]+)\s*\(([^)]+)\)/i);
                if (fkMatch) {
                    // Esta relación será procesada más tarde
                }
            }
            
            return;
        }
        
        // Parsear definición de columna
        const column = parseColumnDefinition(def);
        if (column) {
            // Verificar si la columna tiene restricciones adicionales en su definición
            if (upperDef.includes('PRIMARY KEY')) {
                column.primaryKey = true;
                column.constraints = (column.constraints || '') + ' PRIMARY KEY';
            }
            if (upperDef.includes('REFERENCES')) {
                // Extraer referencia de clave foránea
                const refMatch = def.match(/REFERENCES\s+(?:public\.)?([\w_]+)\s*\(([^)]+)\)/i);
                if (refMatch) {
                    column.foreignKey = true;
                    column.references = {
                        table: refMatch[1],
                        column: refMatch[2]
                    };
                    column.constraints = (column.constraints || '') + ' REFERENCES ' + refMatch[1] + '(' + refMatch[2] + ')';
                }
            }
            if (upperDef.includes('NOT NULL')) {
                column.nullable = false;
                column.constraints = (column.constraints || '') + ' NOT NULL';
            }
            columns.push(column);
        }
    });
    
    // Procesar constraints por separado para detectar más relaciones
    constraints.forEach(constraint => {
        const upperConstraint = constraint.toUpperCase();
        
        // Extraer claves foráneas de constraints
        if (upperConstraint.includes('FOREIGN KEY')) {
            const fkMatch = constraint.match(/FOREIGN\s+KEY\s*\(([^)]+)\)\s+REFERENCES\s+(?:public\.)?([\w_]+)\s*\(([^)]+)\)/i);
            if (fkMatch) {
                // Esta información será usada por detectSQLRelationships
            }
        }
    });
    
    return {
        name: tableName,
        description: `Tabla creada con CREATE TABLE`,
        columns: columns,
        constraints: constraints,
        rowCount: 0
    };
}

// Parsear definición de columna - MEJORADO
function parseColumnDefinition(def) {
    // Dividir por espacios para obtener nombre y tipo
    const parts = def.split(/\s+/);
    if (parts.length < 1) return null;
    
    const name = parts[0].replace(/"/g, ''); // Remover comillas si las hay
    let type = parts[1] || 'unknown';
    let constraints = '';
    
    // Combinar el resto como constraints
    if (parts.length > 2) {
        constraints = parts.slice(2).join(' ');
    }
    
    // Determinar si es clave primaria
    const isPrimaryKey = def.toUpperCase().includes('PRIMARY KEY');
    
    // Determinar si es nullable
    const isNullable = !def.toUpperCase().includes('NOT NULL');
    
    // Verificar si tiene referencia (clave foránea)
    const hasReference = def.toUpperCase().includes('REFERENCES');
    
    return {
        name: name,
        type: type,
        constraints: constraints,
        primaryKey: isPrimaryKey,
        nullable: isNullable,
        foreignKey: hasReference
    };
}

// Parsear FOREIGN KEY constraint - MEJORADO
function parseForeignKey(sql) {
    // Expresión regular mejorada para extraer información de FOREIGN KEY
    const fkMatch = sql.match(/ALTER\s+TABLE\s+(?:public\.)?([\w_]+)\s+ADD\s+CONSTRAINT\s+[\w_]+\s+FOREIGN\s+KEY\s*\(([^)]+)\)\s+REFERENCES\s+(?:public\.)?([\w_]+)\s*\(([^)]+)\)/i);
    
    if (!fkMatch) return null;
    
    return {
        fromTable: fkMatch[1],
        fromColumn: fkMatch[2].replace(/"/g, '').trim(),
        toTable: fkMatch[3],
        toColumn: fkMatch[4].replace(/"/g, '').trim(),
        type: 'foreign_key'
    };
}

// Parsear CREATE TYPE para enums - MEJORADO
function parseEnumType(sql) {
    // Expresión regular para extraer información de ENUM
    const enumMatch = sql.match(/CREATE\s+TYPE\s+(?:public\.)?([\w_]+)\s+AS\s+ENUM\s*\(([^)]+)\)/i);
    
    if (!enumMatch) return null;
    
    const enumName = enumMatch[1];
    const valuesStr = enumMatch[2];
    
    // Parsear valores del enum
    const values = valuesStr
        .split(',')
        .map(v => v.trim().replace(/'/g, '').replace(/"/g, ''));
    
    return {
        name: enumName,
        values: values,
        usedIn: '' // Se llenará más tarde cuando detectemos su uso
    };
}

// Parsear tipos no enumerados (por si acaso)
function parseNonEnumType(sql) {
    const typeMatch = sql.match(/CREATE\s+TYPE\s+(?:public\.)?([\w_]+)/i);
    if (!typeMatch) return null;
    
    return {
        name: typeMatch[1],
        values: [], // Sin valores específicos
        usedIn: ''
    };
}

// Detectar relaciones en SQL - NUEVA FUNCIÓN MEJORADA
function detectSQLRelationships(tables, existingRelationships) {
    const relationships = [];
    const existingRels = new Set();
    
    // Marcar relaciones existentes para evitar duplicados
    existingRelationships.forEach(rel => {
        existingRels.add(`${rel.fromTable}.${rel.fromColumn}->${rel.toTable}.${rel.toColumn}`);
    });
    
    // Buscar relaciones basadas en nombres de columnas y referencias en columnas
    tables.forEach(table => {
        if (!table.columns) return;
        
        table.columns.forEach(column => {
            // Buscar columnas que parezcan claves foráneas por nombre
            const columnName = column.name.toLowerCase();
            if (columnName.endsWith('_id') || columnName.includes('id_')) {
                // Extraer el posible nombre de tabla referenciada
                let referencedTable = '';
                
                if (columnName.endsWith('_id')) {
                    referencedTable = columnName.replace(/_id$/, '');
                } else if (columnName.startsWith('id_')) {
                    referencedTable = columnName.replace(/^id_/, '');
                }
                
                // Buscar tabla con ese nombre
                const targetTable = tables.find(t => 
                    t.name.toLowerCase() === referencedTable || 
                    t.name.toLowerCase() === referencedTable + 's'
                );
                
                if (targetTable) {
                    const relKey = `${table.name}.${column.name}->${targetTable.name}.id`;
                    if (!existingRels.has(relKey)) {
                        relationships.push({
                            fromTable: table.name,
                            fromColumn: column.name,
                            toTable: targetTable.name,
                            toColumn: 'id', // Suponemos que la columna de referencia es 'id'
                            type: 'foreign_key_inferred'
                        });
                        existingRels.add(relKey);
                    }
                }
            }
            
            // Buscar referencias explícitas en constraints de columna
            if (column.references) {
                const relKey = `${table.name}.${column.name}->${column.references.table}.${column.references.column}`;
                if (!existingRels.has(relKey)) {
                    relationships.push({
                        fromTable: table.name,
                        fromColumn: column.name,
                        toTable: column.references.table,
                        toColumn: column.references.column,
                        type: 'foreign_key_column'
                    });
                    existingRels.add(relKey);
                }
            }
            
            // Buscar en constraints de tabla
            if (table.constraints) {
                table.constraints.forEach(constraint => {
                    const upperConstraint = constraint.toUpperCase();
                    if (upperConstraint.includes('FOREIGN KEY')) {
                        const fkMatch = constraint.match(/FOREIGN\s+KEY\s*\(([^)]+)\)\s+REFERENCES\s+(?:public\.)?([\w_]+)\s*\(([^)]+)\)/i);
                        if (fkMatch) {
                            const fromCol = fkMatch[1].replace(/"/g, '').trim();
                            const toTable = fkMatch[2];
                            const toCol = fkMatch[3].replace(/"/g, '').trim();
                            
                            const relKey = `${table.name}.${fromCol}->${toTable}.${toCol}`;
                            if (!existingRels.has(relKey)) {
                                relationships.push({
                                    fromTable: table.name,
                                    fromColumn: fromCol,
                                    toTable: toTable,
                                    toColumn: toCol,
                                    type: 'foreign_key_constraint'
                                });
                                existingRels.add(relKey);
                            }
                        }
                    }
                });
            }
        });
    });
    
    return relationships;
}

// Detectar enums en SQL - NUEVA FUNCIÓN MEJORADA
function detectSQLEnums(tables) {
    const enums = [];
    
    tables.forEach(table => {
        if (!table.columns) return;
        
        table.columns.forEach(column => {
            // Buscar columnas con tipos ENUM
            if (column.type && column.type.toLowerCase().includes('enum')) {
                const enumName = column.type;
                
                enums.push({
                    name: `${table.name}_${column.name}_enum`,
                    values: [enumName], // Solo tenemos el nombre del tipo
                    usedIn: `${table.name}.${column.name}`
                });
            }
            
            // Buscar columnas con check constraints que limiten valores
            if (column.constraints && column.constraints.includes('CHECK')) {
                const checkMatch = column.constraints.match(/CHECK\s*\(.*IN\s*\(([^)]+)\)/i);
                if (checkMatch) {
                    const values = checkMatch[1].split(',').map(v => v.trim().replace(/'/g, '').replace(/"/g, ''));
                    
                    enums.push({
                        name: `${table.name}_${column.name}_values`,
                        values: values,
                        usedIn: `${table.name}.${column.name}`
                    });
                }
            }
        });
    });
    
    return enums;
}

// Función auxiliar para dividir definiciones SQL
function splitSQLDefinitions(content) {
    const definitions = [];
    let current = '';
    let depth = 0;
    
    for (let i = 0; i < content.length; i++) {
        const char = content[i];
        
        if (char === '(') {
            depth++;
            current += char;
        } else if (char === ')') {
            depth--;
            current += char;
        } else if (char === ',' && depth === 0) {
            definitions.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    
    // Agregar la última definición
    if (current.trim()) {
        definitions.push(current.trim());
    }
    
    return definitions;
}

// Inferir tipo de dato a partir de un valor
function inferType(value) {
    if (value === null || value === undefined) {
        return 'unknown';
    }
    
    if (typeof value === 'number') {
        return Number.isInteger(value) ? 'integer' : 'float';
    }
    
    if (typeof value === 'boolean') {
        return 'boolean';
    }
    
    if (typeof value === 'string') {
        // Verificar si es una fecha
        if (/^\d{4}-\d{2}-\d{2}/.test(value) && !isNaN(Date.parse(value))) {
            return 'date';
        }
        
        // Verificar si es un timestamp
        if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(value) && !isNaN(Date.parse(value))) {
            return 'timestamp';
        }
        
        // Verificar longitud para determinar tipo de texto
        return value.length > 100 ? 'text' : 'varchar';
    }
    
    if (Array.isArray(value)) {
        return 'array';
    }
    
    if (typeof value === 'object') {
        return 'json';
    }
    
    return 'unknown';
}