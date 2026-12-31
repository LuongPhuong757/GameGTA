// The page /ghi-cong: whose work is in the game, made of the files that say so
// where that work lies, so that it is never behind them.
import {readFileSync} from 'node:fs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const escape=text=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
// Links to files of the source have no page here: their words alone.
const inline=text=>escape(text)
  .replace(/`([^`]+)`/g,'<code>$1</code>')
  .replace(/\[([^\]]*(?:\[[^\]]*\][^\]]*)*)\]\((https?:[^)\s]+)\)/g,'<a href="$2">$1</a>')
  .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
  .replace(/(^|[\s(—])(https?:\/\/[^\s<)|]+)/g,'$1<a href="$2">$2</a>')
  .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')

export function html(text){
  const out=[]
  let list=false,table=false,code=null
  const shut=()=>{if(list)out.push('</ul>');if(table)out.push('</table>');list=table=false}
  for(const line of text.split('\n')){
    if(line.startsWith('```')){
      if(code){out.push('<pre>'+escape(code.join('\n'))+'</pre>');code=null}else{shut();code=[]}
      continue
    }
    if(code){code.push(line);continue}
    const head=/^(#+)\s+(.*)/.exec(line)
    if(head){shut();out.push(`<h${Math.min(4,head[1].length+1)}>${inline(head[2])}</h${Math.min(4,head[1].length+1)}>`)}
    else if(/^\|[\s:|-]+\|$/.test(line))continue
    else if(line.startsWith('|')){
      if(!table){shut();out.push('<table>');table=true}
      out.push('<tr>'+line.slice(1,line.lastIndexOf('|')).split('|').map(c=>`<td>${inline(c.trim())}</td>`).join('')+'</tr>')
    }
    else if(/^\s*[-*] /.test(line)){if(!list){shut();out.push('<ul>');list=true}out.push('<li>'+inline(line.replace(/^\s*[-*] /,''))+'</li>')}
    else if(line.trim()){shut();out.push('<p>'+inline(line)+'</p>')}
    else shut()
  }
  shut()
  return out.join('\n')
}

export function credits(){
  const readme=read('README.md'),from=readme.indexOf('\n## License')
  if(from<0)throw Error('README.md has no License section for the credits.')
  const rest=readme.slice(from+1),next=rest.slice(3).search(/\n## /)
  const licence=next<0?rest:rest.slice(0,next+3)
  const parts=[licence,read('data/music/CREDITS.md'),read('data/street/CREDITS.md'),read('tools/soldier/shot/CREDITS.md')]
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nguồn và ghi công · Chim Cắt</title>
<style>body{max-width:62rem;margin:0 auto;padding:2rem 1.2rem 5rem;background:#18152f;color:#fff3dc;font:16px/1.6 system-ui,sans-serif;overflow-wrap:anywhere}
a{color:#ffbd75}h1,h2,h3,h4{line-height:1.2;margin-top:2.2em}h1{margin-top:0}table{border-collapse:collapse;font-size:14px;display:block;overflow-x:auto}td{border:1px solid #fff3dc33;padding:.35em .6em;vertical-align:top}pre{white-space:pre-wrap;font-size:13px;opacity:.8}code{font-size:.9em}</style></head>
<body><h1>Nguồn và ghi công</h1>
<p><b>Chim Cắt</b> được phát triển từ <a href="https://github.com/earthtojake/swingverse">swingverse</a>, một game mã nguồn mở theo giấy phép MIT. Nền thành phố, cách dựng hình và phần đu dây là của game gốc. Cốt truyện, phần bắn súng, lính, nhiệm vụ, chơi chung và phim mở đầu là phần làm thêm.</p>
<p>Lời thoại do máy đọc. Nhạc, mô hình, bề mặt và âm thanh của những người dưới đây được dùng theo giấy phép của họ, có chỉnh sửa.</p>
<p><a href="./">Vào game</a></p>
${parts.map(html).join('\n')}
<h2>swingverse</h2><pre>${escape(read('LICENSE'))}</pre>
</body></html>
`
}
