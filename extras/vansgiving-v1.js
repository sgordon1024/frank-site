// A journal feature using owner-confirmed details; the photo is Frank alone.
export function createVansgiving(j,Link){
 return function Vansgiving({event}){
 if(!event)return null;
 return j.jsxs("section",{className:"card vansgiving-feature",id:"vansgiving","aria-labelledby":"vansgiving-heading",children:[
  j.jsxs("div",{className:"vansgiving-copy",children:[
   j.jsx("p",{className:"mono vansgiving-kicker",children:event.when+" · "+event.location}),
   j.jsx("h2",{id:"vansgiving-heading",children:event.title}),
   j.jsx("p",{className:"vansgiving-intro",children:event.summary}),
   j.jsx("ul",{className:"vansgiving-family","aria-label":"Family reunited at Vansgiving",children:event.family.map(p=>j.jsxs("li",{children:[j.jsx("strong",{children:p.name}),j.jsx("span",{children:p.role})]},p.name))}),
   j.jsx("p",{className:"vansgiving-rival",children:event.rivalry}),
   j.jsx("a",{href:"./family.html",className:"vansgiving-link",children:"Meet the family →"})
  ]}),
  j.jsxs("figure",{className:"vansgiving-photo",children:[j.jsx("img",{src:"photos/2026-11-24-joshua-tree-gold.jpg",alt:"Frank in golden desert light in the van at Joshua Tree",width:1116,height:1328,loading:"lazy",decoding:"async"}),j.jsx("figcaption",{className:"mono",children:"Frank in Joshua Tree · Nov 24, 2026"})]})
 ]});
 };
}
