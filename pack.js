const fs=require('fs');
let source=fs.readFileSync('index.html','utf8').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+fs.readFileSync('style.css','utf8')+'</style>')
 .replace(/<script src="([a-z]+.js)"><\/script>/g,(_,path)=>'<script>'+fs.readFileSync(path,'utf8')+'</script>')
 .replace(/src="(assets\/\w+.png)"/g,(_,path)=>'src="data:image/png;base64,'+fs.readFileSync(path).toString('base64')+'"');
fs.writeFileSync('Kitty-Express.html',source);
