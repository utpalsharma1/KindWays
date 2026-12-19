import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
export function emulator(){
 const child=spawn(process.env.KW_PYTHON||'python',['-I','-u',fileURLToPath(new URL('./moto.py',import.meta.url))],{stdio:['pipe','pipe','inherit']})
 const queue=[]
 createInterface({input:child.stdout}).on('line',line=>{
   const response=JSON.parse(line)
   response.headers=Object.fromEntries(Object.entries(response.headers).map(([k,v])=>[k.toLowerCase(),v]))
   response.body=Readable.from([Buffer.from(response.body,'base64')])
   queue.shift().resolve({response})
 })
 child.on('exit',()=>queue.splice(0).forEach(x=>x.reject(Error('Emulator stopped'))))
 return {handle(req){
    return new Promise((resolve,reject)=>{
       queue.push({resolve,reject})
       child.stdin.write(JSON.stringify({headers:req.headers,body:Buffer.from(new Uint8Array(req.body)).toString('base64')})+'\n')
    })
 },destroy(){child.stdin.end()}}
}
