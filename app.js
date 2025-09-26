let currentUser = null;

async function registerUser() {
  const username = document.getElementById("username").value.trim();
  if (!username) return alert("نام کاربری الزامی است");

  const res = await fetch(`/api/register/${username}`);
  const data = await res.json();
  if (data.success) {
    currentUser = data.user.username;
    document.getElementById("uploadSection").classList.remove("hidden");
    loadStories();
  }
}

async function uploadStory() {
  const file = document.getElementById("storyFile").files[0];
  if (!file || !currentUser) return alert("فایلی انتخاب نشده یا کاربر لاگین نیست");

  const formData = new FormData();
  formData.append("story", file);

  const res = await fetch(`/api/story/${currentUser}`, {
    method: "POST",
    body: formData
  });
  const data = await res.json();
  if (data.success) {
    alert("استوری آپلود شد ✅");
    loadStories();
  }
}

async function loadStories() {
  if (!currentUser) return;
  const res = await fetch(`/api/stories/${currentUser}`);
  const data = await res.json();

  const container = document.getElementById("stories");
  container.innerHTML = "";
  data.stories.forEach(story => {
    const div = document.createElement("div");
    div.className = "story";
    if (story.type === "image") {
      div.innerHTML = `<img src="${story.file_path}">`;
      div.onclick = () => openViewer("image", story.file_path);
    } else {
      div.innerHTML = `<video src="${story.file_path}"></video>`;
      div.onclick = () => openViewer("video", story.file_path);
    }
    container.appendChild(div);
  });
}

function openViewer(type, url) {
  document.getElementById("viewer").classList.remove("hidden");
  if (type === "image") {
    document.getElementById("viewerImg").src = url;
    document.getElementById("viewerImg").style.display = "block";
    document.getElementById("viewerVideo").style.display = "none";
  } else {
    document.getElementById("viewerVideo").src = url;
    document.getElementById("viewerVideo").style.display = "block";
    document.getElementById("viewerImg").style.display = "none";
  }
}

function closeViewer() {
  document.getElementById("viewer").classList.add("hidden");
  document.getElementById("viewerImg").src = "";
  document.getElementById("viewerVideo").src = "";
}