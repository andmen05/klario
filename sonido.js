// Cuatro notas cortas para cuando le preguntan al estudiante. Suenan en su computador; no se envían a la reunión.
function sonar() {
  const audio = new AudioContext();
  const volumen = audio.createGain();
  volumen.connect(audio.destination);
  [[660, 0], [880, 0.16], [660, 0.42], [880, 0.58]].forEach(([tono, inicio]) => {
    const nota = audio.createOscillator();
    const desde = audio.currentTime + inicio;
    nota.frequency.value = tono;
    nota.connect(volumen);
    volumen.gain.setValueAtTime(0.18, desde);
    volumen.gain.exponentialRampToValueAtTime(0.001, desde + 0.15);
    nota.start(desde);
    nota.stop(desde + 0.15);
  });
  setTimeout(() => audio.close(), 1000);
}
