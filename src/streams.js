import { stdin, stdout } from "node:process"
import { Readable } from "node:stream"
import { createWriteStream, createReadStream, unlink } from "node:fs"
import http from "node:http"

const serverROM = http.createServer((req, res) => {
    if (req.method === "GET") {
        const filename = `./advanced_streaming_${Date.now()}.txt`;
        
        res.writeHead(200, {
            "content-type": "text/plain", 
            "Transfer-Encoding": "chunked",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
        });

        let writeIndex = 0;
        let readIndex = 0;
        const total = 1e6;
        const chunkText = 'Lorem ipsum dolor sit amet, consectetur adipisicing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n';
        const CHUNK_SIZE = Buffer.byteLength(chunkText);
        const BATCH_SIZE = 100; // Escreve 100 chunks, depois lê 100 chunks
        
        const fileWriter = createWriteStream(filename);
        let fileReader = null;
        let isWriting = false;
        let isReading = false;

        const writeAndReadLoop = () => {
            // FASE 1: ESCREVER lote no disco
            if (writeIndex < total && !isWriting) {
                isWriting = true;
                let written = 0;
                
                const writeBatch = () => {
                    while (writeIndex < total && written < BATCH_SIZE) {
                        fileWriter.write(chunkText);
                        writeIndex++;
                        written++;
                    }
                    
                    isWriting = false;
                    
                    // Inicia leitura depois de escrever um lote
                    setImmediate(() => startReading());
                };
                
                setImmediate(writeBatch);
            }
        };
        
        const startReading = () => {
            // FASE 2: LER do disco o que foi escrito
            if (readIndex < writeIndex && !isReading) {
                isReading = true;
                
                if (!fileReader) {
                    fileReader = createReadStream(filename, {
                        start: readIndex * CHUNK_SIZE,
                        highWaterMark: CHUNK_SIZE * BATCH_SIZE
                    });
                    
                    fileReader.on('data', (chunk) => {
                        // ENVIA chunk lido do disco para cliente
                        res.write(chunk);
                        
                        const chunksRead = Math.floor(chunk.length / CHUNK_SIZE);
                        readIndex += chunksRead;
                        
                    });
                    
                    fileReader.on('end', () => {
                        isReading = false;
                        fileReader = null;
                        
                        if (readIndex < total) {
                            // Continua o ciclo escrever→ler
                            setImmediate(writeAndReadLoop);
                        } else {
                            // Finaliza
                            res.end();
                            fileWriter.end();
                            console.log(`🎉 Streaming ROM concluído! Arquivo: ${filename}`);
                            cleanupFile();
                        }
                    });
                } else {
                    isReading = false;
                }
            }
        };

        const cleanupFile = () => {
            unlink(filename, (err) => {
                if (err) {
                    console.error(`❌ Erro ao remover arquivo ${filename}:`, err.message);
                } else {
                    console.log(`🗑️ Arquivo removido: ${filename}`);
                }
            });
        };
        
        // Inicia o ciclo
        writeAndReadLoop();
        
    } else {
        res.writeHead(405);
        res.end("Método não permitido.");
    }
});

const serverRAM = http.createServer((req, res) => {
    if (req.method === "GET") {
        let i = 0;
        const total = 1e6;

        const chunk = "Lorem ipsum dolor sit amet, consectetur adipisicing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n";

        const readable = new Readable({
            read() {
                if (i < total) {
                    this.push(chunk); // Converte automaticamente para Buffer.
                    i++;
                } else {
                    this.push(null);
                }
                // OU
                /*
                setTimeout(() => {
                    if (i < total) {
                        this.push(chunk); // Converte automaticamente para Buffer.
                        i++;
                    } else {
                        this.push(null);
                    }
                }, 100); 
                */
            }
        });

        res.writeHead(200, {
            "Content-Type": "text/plain",
            "Transfer-Encoding": "chunked",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
        });

        readable.pipe(res);
        console.log(`🎉 Streaming RAM concluído!`);
    } else {
        res.writeHead(405);
        res.end("Método não permitido.");
    }
});

serverROM.listen("3333", () => {
    console.log("Rodando em http://localhost:3333 - Entrega dados em ROM (mais lento)");
});
serverRAM.listen("3334", () => {
    console.log("Rodando em http://localhost:3334 - Entrega dados em RAM (mais rapido)");
});
