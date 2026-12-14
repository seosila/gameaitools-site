(() => {
  const select = document.getElementById("package");
  const plan = new URLSearchParams(location.search).get("plan");
  if (select && plan && Array.from(select.options).some(option => option.value === plan)) {
    select.value = plan;
  }
})();
