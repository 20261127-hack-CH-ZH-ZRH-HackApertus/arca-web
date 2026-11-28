const messages = {
  en: [
    "You’re offline",
    "Connect to the internet to open the catalogue and review images.",
    "Try again",
  ],
  es: [
    "Sin conexión",
    "Conéctate a internet para abrir el catálogo y revisar las imágenes.",
    "Reintentar",
  ],
  de: [
    "Du bist offline",
    "Verbinde dich mit dem Internet, um den Katalog zu öffnen und Bilder zu prüfen.",
    "Erneut versuchen",
  ],
  fr: [
    "Vous êtes hors ligne",
    "Connectez-vous à Internet pour ouvrir le catalogue et vérifier les images.",
    "Réessayer",
  ],
};
let preference;
try {
  preference = localStorage.getItem("arca-language");
} catch {
  // The browser can disable local storage in a private window.
}
const candidates = [
  new URL(location.href).searchParams.get("lang"),
  preference,
  ...navigator.languages,
];
const language =
  candidates
    .map((item) => item?.split("-")[0].toLowerCase())
    .find((item) => Object.hasOwn(messages, item)) || "en";
const [title, message, action] = messages[language];
document.documentElement.lang = language;
document.title = `ARCA · ${title}`;
document.getElementById("title").textContent = title;
document.getElementById("message").textContent = message;
const retry = document.getElementById("retry");
retry.textContent = action;
retry.addEventListener("click", (event) => {
  event.preventDefault();
  location.reload();
});
