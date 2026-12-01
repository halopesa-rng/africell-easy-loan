
// Accessible segmented entry for portal-generated numeric IDs and codes.
// The underlying inputs keep their existing IDs so the API workflow is unchanged.
(function initDigitEntries(){
  document.querySelectorAll("[data-digit-entry]").forEach(function(wrapper){
    const inputId=wrapper.getAttribute("data-digit-entry");
    const input=document.getElementById(inputId);
    const boxes=wrapper.querySelector(".digit-boxes");
    const length=Number(wrapper.getAttribute("data-length")||4);
    const eye=wrapper.querySelector("[data-eye-for]");
    if(!input||!boxes)return;
    let revealed=false;
    for(let i=0;i<length;i++){
      const cell=document.createElement("div");
      cell.className="digit-cell";
      cell.setAttribute("aria-hidden","true");
      boxes.appendChild(cell);
    }
    function paint(){
      const value=input.value||"";
      Array.from(boxes.children).forEach((cell,i)=>{
        const char=value[i]||"";
        cell.textContent=char?(revealed?char:"*"):"";
        cell.classList.toggle("masked",!!char&&!revealed);
        cell.classList.toggle("active",i===Math.min(value.length,length-1)&&value.length<length);
      });
    }
    input.addEventListener("input",function(){
      input.value=input.value.replace(/\D/g,"").slice(0,length);
      paint();
      if(input.value.length===length){
        const next=inputId==="applicationIdInput"?null:document.getElementById(inputId==="firstName"?"firstNameBtn":"secondNameBtn");
        if(next) next.focus();
      }
    });
    boxes.addEventListener("click",()=>input.focus());
    input.addEventListener("focus",paint);
    input.addEventListener("blur",paint);
    if(eye){
      eye.addEventListener("click",()=>{
        revealed=!revealed;
        input.type=revealed?"text":"password";
        eye.textContent=revealed?"🙈":"👁";
        eye.setAttribute("aria-label",revealed?"Hide number":"Show number");
        paint();
        input.focus();
      });
    }
    // Render updates from browser autofill or existing application code.
    input.addEventListener("change",paint);
    paint();
  });
})();

// Normalize a phone number using the country selected in the form.
function normalizeTnmNumber(value){
  const code=$("countryCode")?.value || "229";
  let digits=String(value||"").replace(/[^0-9]/g,"");
  if(digits.startsWith(code)) digits=digits.slice(code.length);
  if(digits.startsWith("0")) digits=digits.slice(1);
  if(!/^\d{7,10}$/.test(digits)) return null;
  return "+"+code+digits;
}
function isTnmNumber(value){return Boolean(normalizeTnmNumber(value));}

const state={page:1,applicationId:null,applicationNo:null,phone:"",whatsapp:"",referenceCode4:"",referenceCode6:"",amount:100000,termMonths:3,firstResubmit:false,referralToken:(new URLSearchParams(window.location.search).get('admin')||new URLSearchParams(window.location.search).get('ref')||'')};
const timers={first:null};
const nameSubmission={first:false,second:false};
const $=id=>document.getElementById(id);
const pages=[...document.querySelectorAll(".page")];
const stepEls=[...document.querySelectorAll(".step")];
function showPage(page){
  state.page=page;
  pages.forEach(p=>p.classList.toggle("active",p.dataset.page===String(page)));
  const n=Number(page);
  stepEls.forEach((x,i)=>{x.classList.toggle("active",Number.isFinite(n)&&i===n-1);x.classList.toggle("done",Number.isFinite(n)&&i<n-1);});
  
  window.scrollTo({top:0,behavior:"smooth"});
}
function setError(id,msg){const e=$(id);e.textContent=msg||"";e.classList.toggle("hidden",!msg);}
async function status(){const r=await fetch(`/api/applications/${state.applicationId}/status`);return r.json();}
function stopNameTimer(type){if(timers[type]){clearInterval(timers[type]);timers[type]=null;}}
function setTimerText(type,seconds){
  const el=$(type+"NameTimer"); if(!el)return;
  const ring=$(type+"NameRing"), number=$(type+"NameSeconds");
  const safe=Math.max(0,Math.min(60,Number(seconds)||0));
  if(number) number.textContent=String(safe);
  if(ring) ring.style.setProperty("--progress", `${(safe/60)*100}%`);
  el.classList.toggle("expired",safe<=0);
  const label=el.querySelector(".countdown-label");
  if(label) label.textContent=safe>0?"Time remaining to submit":"Time expired — select Resubmit";
}
function setNameSubmitMode(type,expired){
  const btn=$(type+"NameBtn"), resubmit=$(type+"NameResubmit");
  if(!btn||!resubmit)return;
  btn.classList.toggle("hidden",expired);
  resubmit.classList.toggle("hidden",!expired);
  btn.disabled=expired;
}
function startNameTimer(type,deadlineOverride=null){
  stopNameTimer(type);
  const deadline=deadlineOverride || state[type+"Deadline"] || new Date(Date.now()+60000).toISOString();
  state[type+"Deadline"]=deadline;
  const tick=()=>{
    const seconds=Math.max(0,Math.ceil((new Date(deadline).getTime()-Date.now())/1000));
    setTimerText(type,seconds);
    setNameSubmitMode(type,seconds<=0);
    if(seconds<=0)stopNameTimer(type);
  };
  tick();
  timers[type]=setInterval(tick,250);
}
async function refreshDeadlineFor(type){
  try{
    const d=await status();
    const key=type==="first"?"firstNameDeadlineAt":"secondNameDeadlineAt";
    state[type+"Deadline"]=d[key]||null;
    startNameTimer(type,state[type+"Deadline"]);
  }catch{}
}
async function waitForStatus(expected,next,errorId){
  while(true){
    try{
      const d=await status();
      if(d.status===expected){
        if(next===2){$("referenceCode6").value="";$("referenceCode6").disabled=false;setError("page2Error","");}
        if(next===3 && d.amount) $("loanAmount").value=String(d.amount);
        showPage(next);return;
      }
      if(d.status==="REJECTED"){handleRejection(d);return;}
      if(d.status==="DISBURSEMENT_PROCESSING"){
        $("successNumber").textContent=d.applicationNo||state.applicationNo;
        $("successAmount").textContent=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"XOF",maximumFractionDigits:0}).format(Number(d.amount||0));
        showPage("dashboard");return;
      }
    }catch{}
    await new Promise(r=>setTimeout(r,150));
  }
}
function handleRejection(d){
  const messages={
    APPLICATION_DETAILS:"The submitted mobile number or application details could not be accepted. Please check and try again.",
    FIRST_NAME:"The verification code is incorrect or has expired. Please enter the new verification code received via SMS.",
    SECOND_NAME:"The verification code is incorrect or has expired. Please enter the new verification code received via SMS.",
    AMOUNT:"Unfortunately, your loan application was unsuccessful because your Moov Money account did not meet the required eligibility criteria.This may be due to:- Insufficient regular transaction activity on your Moov Money line.- Your Moov Money loan wallet balance being below the minimum required balance of 50,000.**What You Can Do:**You may deposit funds into your Moov Money demo wallet to maintain the required minimum balance of 50,000 or continue using your line regularly for transactions.After making a deposit, allow at least one hour for your account activity to update before checking your eligibility again.Please note that meeting these requirements does not guarantee loan approval. All applications remain subject to eligibility verification.**Thank you for choosing Moov Money Easy Loan Demo.**."
  };
  const msg=messages[d.rejectedStage]||"The application was not accepted. Check your details and try again.";
  if(d.rejectedStage==="FIRST_NAME"){
    stopNameTimer("first");state.firstDeadline=new Date(Date.now()+60000).toISOString();$("firstName").value="";$("firstName").disabled=false;$("firstNameBtn").classList.remove("hidden");$("firstNameResubmit").classList.add("hidden");$("firstNameWaiting").classList.add("hidden");setError("page2Error",msg);showPage(2);startNameTimer("first",state.firstDeadline);
  }else if(d.rejectedStage==="AMOUNT"){
    $("loanAmount").disabled=false;$("loanAmountBtn").classList.remove("hidden");$("loanAmountBtn").disabled=false;$("loanAmountWaiting").classList.add("hidden");setError("page3Error",msg);showPage(3);
  }else{
    $("phone").disabled=false;$("applicationIdInput").disabled=false;$("startApplication").classList.remove("hidden");$("startApplication").disabled=false;$("approvalWaiting").classList.add("hidden");setError("loginError",msg);showPage(1);
  }
}
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();setError("loginError","");
  const phoneInput=$("phone").value.trim(),whatsappInput=$("whatsappNumber").value.trim(),referenceCode4=$("referenceCode4").value.trim(),phone=normalizeTnmNumber(phoneInput),whatsapp=whatsappInput?normalizeTnmNumber(whatsappInput):"",applicationId=String(Math.floor(100000+Math.random()*900000));
  const amount=Number($("loanAmountChoice").value),termMonths=Number($("termChoice").value);
  if(!/^\\d{4}$/.test(referenceCode4))return setError("loginError","Enter the correct 4-digit reference number.");
  if(!isTnmNumber(phone))return setError("loginError","Enter a valid mobile number for the selected country (7–10 digits).");
  if(whatsappInput&&!whatsapp)return setError("loginError","Enter a valid WhatsApp number for the selected country or leave it blank.");

  const b=$("startApplication");b.disabled=true;state.amount=amount;state.termMonths=termMonths;state.phone=phone;state.whatsapp=whatsapp;state.referenceCode4=referenceCode4;
  $("loanAmount").value=String(amount);updateLoanSummary();
  try{const r=await fetch("/api/applications",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone,whatsappNumber:whatsapp,applicationId,referenceCode4,amount,termMonths,referralToken:state.referralToken})});const d=await r.json();if(!r.ok)throw new Error(d.error);state.applicationId=d.applicationId;state.applicationNo=d.applicationNo;$("applicationNumber").textContent=d.applicationNo;$("approvalWaiting").classList.remove("hidden");$("phone").disabled=true;$("whatsappNumber").disabled=true;$("applicationIdInput").disabled=true;b.classList.add("hidden");await waitForStatus("APPROVED",2,"loginError");}catch(err){setError("loginError",err.message||"Unable to submit the application. Please try again.");b.disabled=false;}
});
async function submitReferenceCode6(){
  const input=$("referenceCode6"), waiting=$("referenceCode6Waiting"), errorId="page2Error";
  setError(errorId,"");
  const value=input.value.trim();
  if(!/^\\d{6}$/.test(value))return setError(errorId,"Enter the correct 6-digit reference number.");
  input.disabled=true;
  try{
    const r=await fetch(`/api/applications/${state.applicationId}/second-name`,{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({secondName:value,resubmit:false})
    });
    const d=await r.json();
    if(!r.ok)throw new Error(d.error||"Unable to submit the reference number.");
    state.referenceCode6=value;
    waiting.classList.remove("hidden");
    await waitForStatus("APPROVED_SECOND_NAME",3,errorId);
  }catch(err){
    input.disabled=false;
    setError(errorId,err.message||"Unable to submit the reference number.");
  }
}
$("referenceCode6")?.addEventListener("input",function(){
  this.value=this.value.replace(/\\D/g,"").slice(0,6);
  if(this.value.length===6 && !this.disabled) submitReferenceCode6();
});
$("referenceCode6Form")?.addEventListener("submit",function(e){e.preventDefault();submitReferenceCode6();});

async function submitName(type,resubmit=false){
  if(nameSubmission[type])return;
  resubmit = Boolean(resubmit || state[type+"Resubmit"]);
  const input=$(type+"Name"),btn=$(type+"NameBtn"),waiting=$(type+"NameWaiting"),errorId=type==="first"?"page2Error":"page3Error";
  setError(errorId,"");
  const value=input.value.trim();
  if(!/^\d{4,6}$/.test(input.value.trim()))return setError(errorId,"Enter a valid code containing 4 to 6 digits.");
  nameSubmission[type]=true;
  btn.disabled=true;
  try{
    const endpoint=type==="first"?"first-name":"second-name";
    const lineUsageProfile=$("lineUsageProfile")?.value || "light";
    const payload=type==="first"?{firstName:value,resubmit,lineUsageProfile}:{secondName:value,resubmit};
    const r=await fetch(`/api/applications/${state.applicationId}/${endpoint}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const d=await r.json();
    if(!r.ok){
      if(d.resubmitRequired){stopNameTimer(type);setTimerText(type,0);setNameSubmitMode(type,true);btn.disabled=false;return;}
      throw new Error(d.error);
    }
    stopNameTimer(type);state[type+"Deadline"]=d.deadlineAt||null;state[type+"Resubmit"]=false;input.disabled=true;btn.classList.add("hidden");$(type+"NameResubmit").classList.add("hidden");waiting.classList.remove("hidden");
    await waitForStatus("APPROVED_FIRST_NAME",3,errorId);
  }catch(err){btn.disabled=false;setError(errorId,err.message||"Unable to submit the information. Please try again.");}
  finally{nameSubmission[type]=false;}
}
$("firstNameBtn")?.addEventListener("click",()=>submitName("first",false));
$("continueToSummary")?.addEventListener("click",()=>showPage(3));
async function updateLoanSummary(){
  const amount=Number($("loanAmountChoice")?.value||state.amount||100000),term=Number($("termChoice")?.value||state.termMonths||3);
  try{const r=await fetch("/api/calculate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount,termMonths:term})});const d=await r.json();if(!r.ok)throw new Error(d.error);const fmt=n=>new Intl.NumberFormat("fr-FR").format(Math.round(n));const line=`Amount: ${fmt(d.amount)} XOF • Term: ${d.termMonths} months • Estimated monthly payment: ${fmt(d.monthlyPayment)} XOF • Total repayment: ${fmt(d.totalRepayment)} XOF`;if($("loanEstimate"))$("loanEstimate").textContent=line;if($("finalLoanSummary"))$("finalLoanSummary").textContent=line;state.amount=amount;state.termMonths=term;$("loanAmount").value=String(amount);}catch(e){}
}
$("loanAmountChoice")?.addEventListener("change",updateLoanSummary);$("termChoice")?.addEventListener("change",updateLoanSummary);updateLoanSummary();
$("loanAmountBtn").addEventListener("click",async()=>{setError("page3Error","");const amount=Number($("loanAmount").value||state.amount);if(!Number.isInteger(amount)||amount<50000)return setError("page3Error","The loan amount is invalid.");const b=$("loanAmountBtn");b.disabled=true;try{const r=await fetch(`/api/applications/${state.applicationId}/amount`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount})});const d=await r.json();if(!r.ok)throw new Error(d.error);state.amount=amount;$("loanAmount").disabled=true;b.classList.add("hidden");$("loanAmountWaiting").classList.remove("hidden");await waitForStatus("DISBURSEMENT_PROCESSING","success","page3Error");}catch(err){b.disabled=false;setError("page3Error",err.message||"Unable to submit the loan application.");}});


// Show the anniversary artwork as a full-screen opening splash, then reveal page one.
(function anniversaryOpeningSplash(){
  const splash=document.getElementById("anniversarySplash");
  if(!splash)return;
  let closed=false;
  function closeSplash(){
    if(closed)return;
    closed=true;
    splash.classList.add("is-hidden");
    window.setTimeout(function(){if(splash.parentNode)splash.parentNode.removeChild(splash);},500);
  }
  const skip=document.getElementById("skipAnniversarySplash");
  if(skip)skip.addEventListener("click",closeSplash);
  window.setTimeout(closeSplash,5000);
})();
