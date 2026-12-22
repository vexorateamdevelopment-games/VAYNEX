/* Runs first: marks the page as "loading" and guarantees the preloader can never get stuck */
document.documentElement.classList.add("preloading");
window.vxSafety = setTimeout(function () {
    var p = document.getElementById("vxPre");
    if (p && p.parentNode) p.parentNode.removeChild(p);
    document.documentElement.classList.remove("preloading");
}, 10000);
