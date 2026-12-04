// Calendar age, shared by the homepage, stats card and care guide.
export function calendarAge(dob,now=new Date()){
 const [y,m,d]=dob.split("-").map(Number),birth=new Date(y,m-1,d);
 const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 const anniversary=n=>new Date(y,m-1+n,Math.min(d,new Date(y,m+n,0).getDate()));
 let months=Math.max(0,(today.getFullYear()-y)*12+today.getMonth()-(m-1));
 if(months>0&&anniversary(months)>today)months--;
 const days=Math.max(0,Math.round((today-anniversary(months))/86400000));
 const monthText=months+" month"+(months===1?"":"s");
 const dayText=days+" day"+(days===1?"":"s");
 return {months,days,monthText,dayText,text:monthText+(days?" and "+dayText:"")};
}
