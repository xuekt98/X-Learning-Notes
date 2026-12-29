const papers = JSON.parse(document.getElementById('papers').textContent);
const search = document.querySelector('input');
const month = document.getElementById('month');
const category = document.getElementById('category');
const statusText = document.getElementById('status');
const tip = statusText.textContent;
function update(){
  const q = search.value.trim().toLowerCase();
  let count = 0;
  for(const section of document.querySelectorAll('.month')){
    const before = count;
    for(const day of section.querySelectorAll('.day')){
      const matches = day.querySelector('.matches');
      matches.replaceChildren();
      const start = count;
      for(const link of day.querySelectorAll('.report')){
        const key = link.dataset.key;
        link.hidden = true;
        if(month.value && month.value!==section.dataset.month)continue;
        if(category.value && category.value!==key)continue;
        const href = link.getAttribute('href');
        const title = link.firstChild.textContent;
        const byLabel = (day.id.slice(4)+' '+key+' '+title).toLowerCase().includes(q);
        if(!byLabel){
          const prior = matches.childElementCount;
          papers[href].forEach(({name,id},i)=>{
            if(!(id+' '+name).toLowerCase().includes(q))return;
            const a = document.createElement('a');
            a.href = href+'#paper-'+(i+1);
            const num = document.createElement('span');
            num.textContent = id;
            a.append(num,name.replace(/^\d+\. /,''));
            matches.append(a);
          });
          if(matches.childElementCount===prior)continue;
        }
        link.hidden = false;
        count++;
      }
      matches.hidden = !matches.childElementCount;
      day.hidden = start===count;
    }
    section.hidden = count===before;
  }
  statusText.textContent = !count ? '没有找到匹配的报告，请调整搜索词或筛选条件。' :
    (q||month.value||category.value ? '找到 '+count+' 份报告。' : tip);
}
search.addEventListener('input',update);
month.addEventListener('change',update);
category.addEventListener('change',update);
document.querySelector('button').addEventListener('click',()=>{
  search.value=month.value=category.value='';
  update();
  search.focus();
});
window.addEventListener('pageshow',update);
