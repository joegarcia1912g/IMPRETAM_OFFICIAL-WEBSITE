import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createApi } from './http.mjs'
const index = readFileSync(new URL('../web/dist/index.html', import.meta.url))
const api = createApi()
const port = Number(process.env.PORT || 3000)
const server = createServer((req,res)=>api.handle(req,res,()=>{
  if (req.method !== 'GET' || req.url.split('?')[0] !== '/') {
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'})
  res.end(index)
}))
server.once('close',api.close)
server.listen(port, process.env.HOST || '127.0.0.1',()=>console.log('IMPRETAM · puerto ' + port))
