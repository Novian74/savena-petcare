export function whatsappLink(phone) {
  const value = phone?.trim();
  if (!value || !/^\+?[\d\s().–—-]+$/.test(value)) return "";

  let number = value.replace(/\D/g, "");
  if (number.startsWith("00") && !value.startsWith("+")) {
    number = number.slice(2);
  } else if (number.startsWith("0") && !value.startsWith("+")) {
    number = `62${number.slice(1)}`;
  }

  return /^[1-9]\d{7,14}$/.test(number) ? `https://wa.me/${number}` : "";
}
