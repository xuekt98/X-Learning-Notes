// Import the eight numbered chapters only. Each page includes its own figures and math fonts.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {Marked} = require('marked');
const katex = require('katex');
const root = path.resolve(__dirname,'../..');
const src = path.resolve(process.argv[2] || path.join(root,'../learning-notes-bake/Deep Generative Models (Book)'));
const dest = path.join(root,'project_contents/deep_generative_models');
const read = p => fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const esc = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const css = read(path.join(__dirname,'book.css'));
const script = read(path.join(__dirname,'reader.js'));
const dist = path.dirname(require.resolve('katex'));
const license = read(path.join(dist,'../LICENSE'));
const data = p => fs.readFileSync(p).toString('base64');
const mathCSS = read(path.join(dist,'katex.min.css')).replace(/src:url\((fonts\/[\w-]+\.woff2)\)[^}]+/g,
  (_,file) => 'src:url(data:font/woff2;base64,'+data(path.join(dist,file))+') format("woff2")');
assert(!mathCSS.includes('url(fonts/'));
const book = 'Deep Generative Models';
const chapters = [
  ['概率基础知识','大数定律、贝叶斯定理与随机过程'],
  ['机器学习基础','最大似然估计、贝叶斯统计与最大后验概率'],
  ['近似推断','变分推断、分布间的距离与变分下界'],
  ['MCMC 和 Gibbs Sampling','随机模拟、马尔科夫链与平稳分布'],
  ['生成模型和判别模型','两类模型的比较与条件分布推断'],
  ['生成模型','应用场景与模型分类'],
  ['深度自回归模型','有限记忆、RNN、因果卷积与 GPT'],
  ['Flow-Based Model','变量替换、可逆函数与优化目标']
].map(([title,topics],i)=>{
  const no = String(i+1).padStart(2,'0');
  const files = fs.readdirSync(src).filter(f=>f.startsWith(no+'.') && f.endsWith('.md'));
  assert.equal(files.length,1,no);
  return {no,title,topics,href:no+'.html',file:files[0]};
});
const md = new Marked({breaks:true,renderer:{
  html({text}) { return esc(text); },
  link({href,tokens}) {
    assert(/^https?:\/\//.test(href));
    return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${this.parser.parseInline(tokens)}</a>`;
  }
}});
function page(title,body,isChapter=false){
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · 学习笔记</title>
<style>
${isChapter?'/* KaTeX\n'+license+'*/\n'+mathCSS:''}
${css}
</style>
</head>
<body id="top">
<main>${body}</main>
${isChapter?'<script>'+script+'</script>':''}
</body>
</html>
`;
}
function chapter(ch,i){
  const raw = read(path.join(src,ch.file));
  const intro = raw.match(/^([\s\S]*?)^#{1,2} (.+)\n/m);
  const [quote,notice] = [...intro[1].matchAll(/<font [^>]+>(.+?)<\/font>/gi)].map(m=>m[1].replaceAll('**',''));
  assert(quote);
  const title = intro[2].replace(/^第.部分\s*/,'');
  let text = raw.slice(intro[0].length);
  // The duplicate in res/08 uses chapter 8 numbering. Keep the main draft's offline image.
  if(ch.no==='08') text=text.replace(/^(#{2,4} )6\./gm,(_,prefix)=>prefix+'8.');
  const tokens = [];
  function hold(html){
    tokens.push(html);
    return 'DGMPLACEHOLDER'+(tokens.length-1)+'END';
  }
  const restore = str=>str.replace(/DGMPLACEHOLDER(\d+)END/g,(_,n)=>tokens[n]);
  let figures=0, formulas=0;
  text=text.replace(/\x60/g,'').replace(/<br\s*\/>/g,'\n\n')
    .replace(/<font color=blue>(.*?)<\/font>/g,'$1')
    .replace(/\$\$([\s\S]*?)\$\$|\$([^\n$]+)\$/g,(_,block,inline)=>{
      const displayMode=block!==undefined;
      const math=katex.renderToString((block??inline).trim(),{displayMode,strict:'ignore',trust:false,throwOnError:true});
      formulas++;
      if(displayMode) return '\n\n'+hold(`<div class="equation">${math}</div>`)+'\n\n';
      return hold(`<span class="inline">${math}</span>`);
    });
  assert(!text.includes('$'),ch.file);
  let topic=ch.title;
  text=text.replace(/^#{2,4} (.+)$|^!\[img\]\((res\/\d{2}\/\d+\.(png|jpg))\)\s*$/gm,(line,heading,file,type)=>{
    if(heading){topic=heading;return line;}
    figures++;
    const image=data(path.join(src,file));
    const alt=esc(topic.replace(/DGMPLACEHOLDER\d+END/g,'')+' · 图 '+figures);
    return '\n\n'+hold(`<img src="data:image/${type==='jpg'?'jpeg':'png'};base64,${image}" alt="${alt}" role="button" tabindex="0" title="点击查看原图">`)+'\n\n';
  });
  assert.equal(figures,(raw.match(/!\[/g)||[]).length);
  // Protect emphasis adjacent to Chinese punctuation from Markdown boundary rules.
  text=text.replace(/\*\*\*([^\n]+?)\*\*\*/g,(_,t)=>hold('<strong><em>'+esc(t)+'</em></strong>'))
    .replace(/\*\*([\s\S]*?)\*\*/g,(_,t)=>hold('<strong>'+restore(esc(t).replace(/\n/g,'<br>'))+'</strong>'));
  const toc=[];
  let content=md.parse(text)
    .replace(/<p>(DGMPLACEHOLDER\d+END)<\/p>/g,'$1')
    .replace(/<h([234])>(.*?)<\/h\1>/g,(_,level,heading)=>{
      const id='section-'+(toc.length+1);
      toc.push(`<a class="level${level}" href="#${id}">${restore(heading)}</a>`);
      return `<h${level} id="${id}">${heading}</h${level}>`;
    }).replace(/(<h[34] id="section-\d+">参考内容<\/h[34]>\s*<p>[\s\S]*?<\/p>)/g,'<div class="refs">$1</div>');
  content=restore(content);
  assert(!content.includes('DGMPLACEHOLDER'));
  assert.equal((content.match(/class="katex"/g)||[]).length,formulas);
  assert.equal((content.match(/href="https?:/g)||[]).length,(raw.match(/https?:\/\//g)||[]).length);
  const adjacent=(other,label)=>other?
    `<a href="${other.href}"><small>${label} · ${other.no}</small><span>${other.title}</span></a>`:
    '<a href="index.html">章节目录</a>';
  const html=page(ch.no+' '+ch.title+' · '+book,`
<nav><a href="index.html#chapter-${ch.no}">← ${book}</a><span>/　${ch.no}</span><a href="../index.html">学习笔记</a></nav>
<header><div><div class="label">Chapter ${ch.no}</div><h1>${esc(title)}</h1></div></header>
<div class="reader">
<aside><details open><summary>本章目录</summary>${toc.join('\n')}</details></aside>
<article>
<blockquote>${esc(quote)}</blockquote>
${notice?'<p class="notice">'+esc(notice)+'</p>':''}
${content}
</article></div>
<div class="bottom">${adjacent(chapters[i-1],'← 上一章')}${adjacent(chapters[i+1],'下一章 →')}</div>
<footer><a href="index.html">章节目录</a><a href="#top">回到顶部 ↑</a></footer>
<dialog aria-label="查看原图"><button>关闭 ×</button><img alt=""></dialog>`,true);
  console.log(ch.no,{figures,formulas,sections:toc.length});
  return html;
}

// A family of contours illustrates how a nonlinear map bends a density.
function contours(){
  const curves=[];
  for(let j=1;j<=14;j++){
    const points=[];
    const r=j/14;
    for(let a=0;a<120;a++){
      const t=a*Math.PI/60;
      const x=r*Math.cos(t),y=r*Math.sin(t);
      const u=155+122*x+19*y;
      const v=72+44*y-22*Math.sin(3.6*x)+10*x*y;
      points.push(u.toFixed(1)+','+v.toFixed(1));
    }
    curves.push(`<polygon points="${points.join(' ')}" opacity="${(1-.049*j).toFixed(2)}"/>`);
  }
  return `<svg viewBox="0 0 310 146" fill="none" stroke="#246bc1" stroke-width="1.6" aria-hidden="true">${curves.join('')}<circle cx="155" cy="72" r="3" fill="#145bb5"/></svg>`;
}
const list=chapters.map(ch=>`<li id="chapter-${ch.no}"><a href="${ch.href}"><span class="number">${ch.no}</span><span class="chapter">${ch.title}</span><span class="topics">${ch.topics}</span></a></li>`).join('\n');
const index=page(book,`
<nav><a href="../index.html">← 学习笔记</a><span>/　深度生成模型</span></nav>
<header><div><div class="label">深度生成模型 · 章节目录</div><h1>${book}</h1></div>${contours()}</header>
<ol class="catalog">${list}</ol>
<footer><a href="../index.html">← 学习笔记</a><span>共 ${chapters.length} 章</span></footer>`);
const pages=chapters.map(chapter);
fs.mkdirSync(dest,{recursive:true});
chapters.forEach((ch,i)=>fs.writeFileSync(path.join(dest,ch.href),pages[i]));
fs.writeFileSync(path.join(dest,'index.html'),index);
