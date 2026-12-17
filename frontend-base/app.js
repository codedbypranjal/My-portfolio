async function loadProfile() {
  // this is just a declaration part
  const nameEl = document.getElementById("name");
  const titleEl = document.getElementById("title");
  const emailEl = document.getElementById("email");
  const skillsEl = document.getElementById("skills");

  try {
    const response = await fetch("http://127.0.0.1:8000/profile");

    if (!response.ok) {
      console.log("PATH 1: server replied with error status", response.status);
      nameEl.textContent = "Could not load profile";
      return;
    }

    const data = await response.json();
    nameEl.textContent = data.name;
    titleEl.textContent = data.title;
    emailEl.textContent = data.contact.email;

    data.skills.forEach(skill => {
      const li = document.createElement("li");
      li.textContent = skill;
      skillsEl.appendChild(li);
    });
  } catch (error) {
  console.log("PATH 2: fetch threw", error);
  nameEl.textContent = "Could not load profile";
}
}

loadProfile();