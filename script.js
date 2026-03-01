let events = JSON.parse(localStorage.getItem('brusselsEvents')) || [];

const container = document.getElementById("events-container");
const myEventsList = document.getElementById("myEventsList");
const searchInput = document.getElementById("search");
const startBtn = document.getElementById("startBtn");
const intro = document.getElementById("intro");
const mainContent = document.getElementById("mainContent");
const form = document.getElementById("createEventForm");
const modal = document.getElementById("registrationModal");
const closeModal = document.querySelector(".close");
const registrationForm = document.getElementById("registrationForm");
const categoryFilter = document.getElementById("categoryFilter");
let currentEventIndex = null;

// UTILISATEUR UNIQUE
function getUserId() {
    if (!localStorage.getItem('brusselsUserId')) {
        localStorage.setItem('brusselsUserId', Date.now().toString());
    }
    return localStorage.getItem('brusselsUserId');
}

// AFFICHAGE EVENTS
function displayEvents(list) {
    container.innerHTML = "";
    if(list.length===0){
        container.innerHTML="<p style='grid-column:1/-1;text-align:center;color:#ccc;'>Aucune soirée disponible</p>";
        return;
    }
    const maxParticipants = Math.max(...list.map(e=>e.participantsList?.length||0));
    list.forEach((event,index)=>{
        const card = document.createElement("div");
        card.classList.add("event-card");
        let count = event.participantsList?.length || 0;
        let progress = Math.min(100,(count/event.maxParticipants)*100);

        // Avatars
        let avatarsHTML="";
        if(event.participantsList){
            avatarsHTML='<div class="avatar-container">'+
            event.participantsList.map(u=>`<div class="avatar">${u.name[0]}</div>`).join('')+
            '</div>';
        }

        // Badge popularité
        let popularHTML = "";
        if(count===maxParticipants && count>0) popularHTML='<div class="popular-badge">Populaire</div>';

        // Notification presque complète
        if(count >= event.maxParticipants-1 && !event.notified){
            alert(`La soirée "${event.name}" est presque complète !`);
            event.notified = true;
        }

        let registered = event.participantsList?.some(u=>u.userId===getUserId());

        let priceHTML = "";
        if(event.paid) priceHTML = `<p><strong>Prix:</strong> €${event.price}</p>`;

        card.innerHTML=`
        <div style="position:relative;">
        <img src="${event.image||'https://source.unsplash.com/400x300/?party,nightclub'}" alt="${event.name}">
        ${popularHTML}
        </div>
        <div class="event-info">
        <div>
        <h3>${event.name}</h3>
        <p><strong>Date:</strong> ${event.date}</p>
        <p><strong>Lieu:</strong> ${event.location}</p>
        <p><strong>Catégorie:</strong> ${event.category}</p>
        ${priceHTML}
        <p>${event.description||''}</p>
        <p><strong>Participants:</strong> ${count} / ${event.maxParticipants}</p>
        <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
        ${avatarsHTML}
        <p><strong>Âge minimum:</strong> ${event.minAge}</p>
        </div>
        <button class="register-btn" onclick="toggleRegistration(${index})">${registered?"Se désinscrire":"Je participe"}</button>
        <button class="delete-btn" onclick="deleteEvent(${index})">Supprimer</button>
        </div>
        `;
        container.appendChild(card);
    });
    displayMyEvents();
}

// AFFICHER MES INSCRIPTIONS
function displayMyEvents(){
    const myId = getUserId();
    let myList = [];
    events.forEach(e=>{
        if(e.participantsList?.some(u=>u.userId===myId)) myList.push(e);
    });
    myEventsList.innerHTML = "";
    if(myList.length===0){
        myEventsList.innerHTML="<p>Vous n'êtes inscrit à aucune soirée.</p>";
        return;
    }
    myList.forEach(e=>{
        let priceText = e.paid ? ` - €${e.price}` : "";
        myEventsList.innerHTML += `<p>${e.name} (${e.date}) à ${e.location}${priceText}</p>`;
    });
}

// START BUTTON
startBtn.addEventListener("click",()=>{
    intro.style.display="none";
    mainContent.style.display="block";
    displayEvents(events);
});

// RECHERCHE ET FILTRE
function filterAndDisplay(){
    const filtered = events.filter(e=>{
        return e.name.toLowerCase().includes(searchInput.value.toLowerCase())
        && (categoryFilter.value==="" || e.category===categoryFilter.value);
    });
    displayEvents(filtered);
}

searchInput.addEventListener("input", filterAndDisplay);
categoryFilter.addEventListener("change", filterAndDisplay);

// CREER SOIREE
form.addEventListener("submit",(e)=>{
    e.preventDefault();
    const paid = document.getElementById("eventPaid").checked;
    const price = paid ? parseFloat(document.getElementById("eventPrice").value) || 0 : 0;
    const newEvent={
        name:document.getElementById("eventName").value,
        date:document.getElementById("eventDate").value,
        location:document.getElementById("eventLocation").value,
        image:document.getElementById("eventImage").value,
        description:document.getElementById("eventDescription").value,
        category:document.getElementById("eventCategory").value,
        maxParticipants:parseInt(document.getElementById("eventMaxParticipants").value),
        minAge:parseInt(document.getElementById("eventMinAge").value),
        participantsList:[],
        notified:false,
        paid:paid,
        price:price
    };
    events.push(newEvent);
    saveAndDisplay();
    form.reset();
    document.getElementById("eventPrice").style.display="none";
});

// AFFICHER/ CACHER PRIX SOIREE PAYANTE
document.getElementById("eventPaid").addEventListener("change",function(){
    document.getElementById("eventPrice").style.display = this.checked ? "block" : "none";
});

// INSCRIPTION / DESINSCRIPTION
function toggleRegistration(index){
    currentEventIndex=index;
    const event=events[index];
    let registered=event.participantsList.some(u=>u.userId===getUserId());
    if(registered){
        event.participantsList=event.participantsList.filter(u=>u.userId!==getUserId());
        saveAndDisplay();
    }else{
        if(event.participantsList.length>=event.maxParticipants){
            alert("La soirée est complète !");
            return;
        }
        modal.style.display="flex";
    }
}

// SUBMIT INSCRIPTION
registrationForm.addEventListener("submit",(e)=>{
    e.preventDefault();
    const name=document.getElementById("regName").value;
    const commune=document.getElementById("regCommune").value;
    const age=parseInt(document.getElementById("regAge").value);
    const email=document.getElementById("regEmail").value;
    const event=events[currentEventIndex];
    if(age<event.minAge){
        alert("Vous ne remplissez pas l'âge minimum requis !");
        return;
    }
    event.participantsList.push({userId:getUserId(),name,commune,age,email});
    modal.style.display="none";
    registrationForm.reset();
    saveAndDisplay();
});

// CLOSE MODAL
closeModal.onclick=()=>modal.style.display="none";
window.onclick=e=>{ if(e.target==modal) modal.style.display="none"; }

// SUPPRIMER SOIREE
function deleteEvent(index){
    if(confirm("Voulez-vous vraiment supprimer cette soirée ?")){
        events.splice(index,1);
        saveAndDisplay();
    }
}

// SAVE TO LOCAL STORAGE + DISPLAY
function saveAndDisplay(){
    localStorage.setItem('brusselsEvents',JSON.stringify(events));
    filterAndDisplay();
}