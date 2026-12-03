// ECHO ROOT scaffold stub: draws placeholder text until game logic lands.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

ctx.fillStyle = '#ffffff';
ctx.font = '48px sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('ECHO ROOT', canvas.width / 2, canvas.height / 2);