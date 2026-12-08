'use strict';

const $ = (id) => document.getElementById(id);
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const HEADER_SIZE = 7;
const ENCRYPTED_OVERHEAD = 44;
const PBKDF2_ITERATIONS = 150000;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============ Animasi latar ============ */
const globe = $('globe');
const globeContext = globe?.getContext('2d');

let viewportWidth = 0;
let viewportHeight = 0;
let pixelRatio = 1;
let scrollPosition = 0;
let globeAngle = 0;
let previousFrameTime = 0;

function resizeGlobe() {
  if (!globe || !globeContext) return;

  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  viewportWidth = window.innerWidth;
  viewportHeight = window.innerHeight;
  globe.width = viewportWidth * pixelRatio;
  globe.height = viewportHeight * pixelRatio;
}

window.addEventListener('resize', resizeGlobe);
window.addEventListener(
  'scroll',
  () => {
    scrollPosition = window.scrollY;
  },
  { passive: true },
);
resizeGlobe();

const POINT_COUNT = 7000;
const points = [];
const goldenAngle = Math.PI * (3 - Math.sqrt(5));

for (let i = 0; i < POINT_COUNT; i += 1) {
  const y = 1 - (2 * (i + 0.5)) / POINT_COUNT;
  const radius = Math.sqrt(1 - y * y);
  const theta = goldenAngle * i;
  const x = Math.cos(theta) * radius;
  const z = Math.sin(theta) * radius;
  const noise =
    Math.sin(x * 3.1 + Math.sin(y * 2.7 + z * 1.3) * 1.7) +
    Math.sin(y * 4.3 + Math.sin(z * 3.3 + x * 2.1) * 1.5) +
    Math.sin(z * 3.7 + Math.sin(x * 2.9 + y * 1.1) * 1.9);

  points.push([x, y, z, noise > 0.35 ? 1 : 0]);
}

function drawGlobe(timestamp) {
  if (!globeContext) return;

  const elapsed = Math.min(timestamp - previousFrameTime, 50);
  previousFrameTime = timestamp;
  if (!prefersReducedMotion) globeAngle += elapsed * 0.00012;

  globeContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  globeContext.clearRect(0, 0, viewportWidth, viewportHeight);

  const progress = Math.min(scrollPosition / (viewportHeight * 2), 1);
  const radius = Math.min(viewportWidth, viewportHeight) * (0.62 - 0.12 * progress);
  const centerX = viewportWidth * (0.66 - 0.3 * progress);
  const centerY = viewportHeight * (0.52 - 0.1 * progress) - scrollPosition * 0.02;
  const cosAngle = Math.cos(globeAngle);
  const sinAngle = Math.sin(globeAngle);
  const cosTilt = Math.cos(0.35);
  const sinTilt = Math.sin(0.35);
  const pointSize = Math.max(2, Math.round(radius / 90));

  for (const point of points) {
    const [pointX, pointY, pointZ, isLand] = point;
    const rotatedX = pointX * cosAngle + pointZ * sinAngle;
    const rotatedZ = -pointX * sinAngle + pointZ * cosAngle;
    const projectedY = pointY * cosTilt - rotatedZ * sinTilt;
    const projectedZ = pointY * sinTilt + rotatedZ * cosTilt;

    if (projectedZ < 0) continue;

    const light =
      Math.max(0, -rotatedX * 0.55 - projectedY * 0.35 + projectedZ * 0.75);
    const size =
      pointSize *
      (isLand ? 0.5 + light * 1.1 : 0.3 + light * 0.5);

    globeContext.globalAlpha = isLand
      ? 0.25 + 0.75 * light
      : 0.1 + 0.35 * light;
    globeContext.fillStyle = isLand ? '#ff1f1f' : '#8a1010';
    globeContext.fillRect(
      centerX + rotatedX * radius - size / 2,
      centerY + projectedY * radius - size / 2,
      size,
      size,
    );
  }

  globeContext.globalAlpha = 1;
  window.requestAnimationFrame(drawGlobe);
}

window.requestAnimationFrame(drawGlobe);

/* ============ Animasi scroll ============ */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.12 },
);

document.querySelectorAll('.rv').forEach((element) => {
  revealObserver.observe(element);
});

const ghosts = [...document.querySelectorAll('.ghost')];
if (!prefersReducedMotion) {
  window.addEventListener(
    'scroll',
    () => {
      ghosts.forEach((element) => {
        const speed = Number(element.dataset.s);
        element.style.transform = `translateY(${window.scrollY * speed * 3}px)`;
      });
    },
    { passive: true },
  );
}

/* ============ Judul dinamis ============ */
const title = $('ttl');
title.textContent = '';

['StegoLSB', 'Studio'].forEach((word, lineIndex) => {
  if (lineIndex) title.appendChild(document.createElement('br'));

  [...word].forEach((character, characterIndex) => {
    const span = document.createElement('span');
    span.textContent = character;
    span.dataset.character = character;
    span.setAttribute('aria-hidden', 'true');

    if (lineIndex === 0 && characterIndex >= 5) {
      span.style.color = 'var(--red)';
    }

    title.appendChild(span);
  });
});

const cursor = document.createElement('span');
cursor.className = 'cur';
cursor.textContent = '_';
cursor.setAttribute('aria-hidden', 'true');
title.appendChild(cursor);

let titleIsScrambling = false;

function scrambleTitle() {
  if (prefersReducedMotion || titleIsScrambling) return;

  titleIsScrambling = true;
  const characters = [...title.querySelectorAll('span[data-character]')];
  let completed = 0;

  characters.forEach((character, index) => {
    let frame = 0;
    const finalFrame = 6 + index * 2;
    const interval = window.setInterval(() => {
      frame += 1;

      if (frame >= finalFrame) {
        character.textContent = character.dataset.character;
        window.clearInterval(interval);
        completed += 1;

        if (completed === characters.length) {
          titleIsScrambling = false;
        }
      } else {
        character.textContent = Math.random() < 0.5 ? '0' : '1';
      }
    }, 50);
  });
}

title.addEventListener('pointerenter', scrambleTitle);
scrambleTitle();

if (!prefersReducedMotion) {
  window.addEventListener(
    'scroll',
    () => {
      const progress = Math.min(
        window.scrollY / (window.innerHeight * 0.7),
        1,
      );
      title.style.transformOrigin = 'left top';
      title.style.transform =
        `translateY(${window.scrollY * 0.25}px) ` +
        `scale(${1 - progress * 0.25})`;
      title.style.opacity = String(1 - progress);
    },
    { passive: true },
  );
}

/* ============ Jendela ============ */
const desk = $('desk');
const windows = [...desk.querySelectorAll('.win')];
const dockButtons = [...desk.querySelectorAll('.dock button')];
let topZIndex = 10;

function bringToFront(windowElement) {
  windowElement.style.zIndex = String(++topZIndex);
}

function setWindowVisible(windowElement, isVisible) {
  windowElement.classList.toggle('off', !isVisible);

  const button = dockButtons.find(
    (dockButton) => dockButton.dataset.window === windowElement.id,
  );
  if (button) button.setAttribute('aria-pressed', String(isVisible));

  if (isVisible) bringToFront(windowElement);
}

function layoutWindows() {
  const useStackLayout = window.innerWidth < 760;
  desk.classList.toggle('stack', useStackLayout);
  if (useStackLayout) return;

  const deskWidth = desk.clientWidth;
  const firstWidth = Math.min(500, deskWidth * 0.5);
  const secondWidth = Math.min(440, deskWidth * 0.42);
  const thirdWidth = Math.min(540, deskWidth * 0.55);

  [
    [0, 56, firstWidth],
    [deskWidth - secondWidth, 150, secondWidth],
    [deskWidth * 0.22, 900, thirdWidth],
  ].forEach(([left, top, width], index) => {
    const windowElement = windows[index];
    if (windowElement.dataset.placed) return;

    windowElement.dataset.placed = 'true';
    windowElement.style.left = `${left}px`;
    windowElement.style.top = `${top}px`;
    windowElement.style.width = `${width}px`;
  });
}

windows.forEach((windowElement) => {
  const titleBar = windowElement.querySelector('.bar');
  const [closeButton, minimizeButton] = titleBar.querySelectorAll('i');

  closeButton.title = 'Tutup';
  minimizeButton.title = 'Minimalkan';

  closeButton.onclick = () => setWindowVisible(windowElement, false);
  minimizeButton.onclick = () => {
    windowElement.classList.toggle('min');
  };

  windowElement.addEventListener('pointerdown', () => {
    bringToFront(windowElement);
  });

  titleBar.addEventListener('pointerdown', (event) => {
    if (
      desk.classList.contains('stack') ||
      event.target.closest('i')
    ) {
      return;
    }

    const startX = event.clientX - windowElement.offsetLeft;
    const startY = event.clientY - windowElement.offsetTop;
    titleBar.setPointerCapture(event.pointerId);

    const onPointerMove = (moveEvent) => {
      windowElement.style.left =
        `${Math.max(
          0,
          Math.min(desk.clientWidth - 90, moveEvent.clientX - startX),
        )}px`;
      windowElement.style.top =
        `${Math.max(
          40,
          Math.min(desk.clientHeight - 40, moveEvent.clientY - startY),
        )}px`;
    };

    const stopDragging = () => {
      titleBar.removeEventListener('pointermove', onPointerMove);
      titleBar.removeEventListener('pointerup', stopDragging);
      titleBar.removeEventListener('pointercancel', stopDragging);
    };

    titleBar.addEventListener('pointermove', onPointerMove);
    titleBar.addEventListener('pointerup', stopDragging);
    titleBar.addEventListener('pointercancel', stopDragging);
  });

  windowElement.addEventListener('dragover', (event) => {
    event.preventDefault();
    windowElement.classList.add('drag');
  });

  windowElement.addEventListener('dragleave', () => {
    windowElement.classList.remove('drag');
  });

  windowElement.addEventListener('drop', (event) => {
    event.preventDefault();
    windowElement.classList.remove('drag');

    const file = event.dataTransfer?.files[0];
    if (!file) return;

    if (windowElement.id === 'sembunyi') {
      $('cover').value = '';
      handleCoverFile(file);
    } else if (windowElement.id === 'ekstrak') {
      handleExtractFile(file);
    }
  });
});

dockButtons.forEach((button) => {
  button.onclick = () => {
    const windowElement = $(button.dataset.window);
    setWindowVisible(
      windowElement,
      windowElement.classList.contains('off'),
    );
  };
});

layoutWindows();
window.addEventListener('resize', layoutWindows);

/* ============ Enkripsi AES-GCM ============ */
async function deriveKey(password, salt) {
  if (!window.crypto?.subtle) {
    throw new Error('Enkripsi memerlukan konteks HTTPS atau localhost.');
  }

  const passwordKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    passwordKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptBytes(bytes, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherText = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      await deriveKey(password, salt),
      bytes,
    ),
  );

  const encrypted = new Uint8Array(28 + cipherText.length);
  encrypted.set(salt);
  encrypted.set(iv, 16);
  encrypted.set(cipherText, 28);
  return encrypted;
}

async function decryptBytes(encrypted, password) {
  if (encrypted.length < 28) {
    throw new Error('Data terenkripsi tidak lengkap.');
  }

  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: encrypted.slice(16, 28) },
        await deriveKey(password, encrypted.slice(0, 16)),
        encrypted.slice(28),
      ),
    );
  } catch {
    throw new Error('Kata sandi salah atau data rusak.');
  }
}

/* ============ Inti LSB ============ */
function getCapacity(canvas) {
  return Math.floor((canvas.width * canvas.height * 3) / 8) - HEADER_SIZE;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Tidak ada berkas gambar.'));
      return;
    }

    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;

      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas tidak dapat dibuat.'));
        return;
      }

      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
      URL.revokeObjectURL(url);

      resolve({
        canvas,
        original: context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        ),
      });
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gambar tidak dapat dibaca.'));
    };

    image.src = url;
  });
}

function embedPayload(source, payload) {
  const { canvas, original } = source;
  const data = new Uint8ClampedArray(original.data);
  let dataIndex = 0;

  for (
    let pixelIndex = 0;
    pixelIndex < data.length && dataIndex < payload.length * 8;
    pixelIndex += 1
  ) {
    if (pixelIndex % 4 === 3) continue;

    const payloadByte = payload[dataIndex >> 3];
    const payloadBit =
      (payloadByte >> (7 - (dataIndex & 7))) & 1;
    data[pixelIndex] = (data[pixelIndex] & 254) | payloadBit;
    dataIndex += 1;
  }

  const output = document.createElement('canvas');
  output.width = canvas.width;
  output.height = canvas.height;
  output
    .getContext('2d')
    .putImageData(new ImageData(data, canvas.width, canvas.height), 0, 0);
  return output;
}

function createBitReader(pixelData) {
  let index = 0;

  return () => {
    let value = 0;

    for (let bit = 0; bit < 8; bit += 1) {
      if (index % 4 === 3) index += 1;

      if (index >= pixelData.length) {
        throw new Error('Data berakhir di tengah jalan.');
      }

      value = (value << 1) | (pixelData[index] & 1);
      index += 1;
    }

    return value;
  };
}

function drawLSBMap(outputCanvas) {
  const sourceContext = outputCanvas.getContext('2d');
  const sourceData = sourceContext.getImageData(
    0,
    0,
    outputCanvas.width,
    outputCanvas.height,
  ).data;
  const map = $('map');

  map.width = outputCanvas.width;
  map.height = outputCanvas.height;

  const mapContext = map.getContext('2d');
  const mapData = mapContext.createImageData(
    outputCanvas.width,
    outputCanvas.height,
  );

  for (let i = 0; i < sourceData.length; i += 4) {
    mapData.data[i] =
      ((sourceData[i] & 1) +
        (sourceData[i + 1] & 1) +
        (sourceData[i + 2] & 1)) *
      85;
    mapData.data[i + 3] = 255;
  }

  mapContext.putImageData(mapData, 0, 0);
}

/* ============ UI sembunyikan ============ */
let coverSource = null;
let outputCanvas = null;

function setCapacityMessage(message, isError = false) {
  const capacity = $('cap');
  capacity.textContent = message;
  capacity.className = `meta${isError ? ' bad' : ''}`;
}

function clearGeneratedOutput() {
  outputCanvas = null;
  $('encOut').textContent = '';
  $('encMsg').textContent = '';
  $('encMsg').className = 'msg';
  $('dl').hidden = true;
  $('mapBtn').hidden = true;
  $('map').hidden = true;
  $('mapBtn').textContent = 'Lihat peta LSB';
}

function updateHideForm() {
  const messageBytes = encoder.encode($('msg').value).length;
  const isEncrypted = Boolean($('pw1').value);
  const requiredBytes =
    messageBytes + (isEncrypted ? ENCRYPTED_OVERHEAD : 0);
  const sizeLabel = $('size');

  sizeLabel.textContent = `${requiredBytes} byte`;
  sizeLabel.className = 'meta';
  $('capFill').style.width = '0';
  $('capBar').classList.remove('bad');

  let canEncrypt = Boolean(coverSource);
  if (coverSource) {
    const capacity = getCapacity(coverSource.canvas);
    sizeLabel.textContent =
      `${requiredBytes.toLocaleString('id-ID')} dari ` +
      `${capacity.toLocaleString('id-ID')} byte`;
    $('capFill').style.width =
      `${Math.min(100, (requiredBytes / capacity) * 100)}%`;

    if (requiredBytes > capacity) {
      sizeLabel.className = 'meta bad';
      $('capBar').classList.add('bad');
    }

    canEncrypt =
      messageBytes > 0 &&
      requiredBytes <= capacity;
  }

  $('enc').disabled = !canEncrypt;
}

$('msg').addEventListener('input', () => {
  clearGeneratedOutput();
  updateHideForm();
});

$('pw1').addEventListener('input', () => {
  clearGeneratedOutput();
  updateHideForm();
});

async function handleCoverFile(file) {
  coverSource = null;
  clearGeneratedOutput();

  if (!file) {
    setCapacityMessage('Pilih gambar untuk melihat kapasitas.');
    updateHideForm();
    return;
  }

  try {
    const loaded = await loadImage(file);
    coverSource = loaded;

    setCapacityMessage(
      `${loaded.canvas.width} × ${loaded.canvas.height} piksel. ` +
      `Kapasitas ${getCapacity(loaded.canvas).toLocaleString('id-ID')} byte.`,
    );
  } catch (error) {
    setCapacityMessage(error.message, true);
  }

  updateHideForm();
}

$('cover').addEventListener('change', (event) => {
  handleCoverFile(event.target.files[0]);
});

$('enc').addEventListener('click', async () => {
  if (!coverSource) return;

  const message = $('encMsg');
  message.className = 'msg';
  message.textContent = 'Memproses...';
  $('enc').disabled = true;

  try {
    let data = encoder.encode($('msg').value);
    let flag = 0;

    if ($('pw1').value) {
      data = await encryptBytes(data, $('pw1').value);
      flag = 1;
    }

    const payload = new Uint8Array(HEADER_SIZE + data.length);
    payload[0] = 76;
    payload[1] = 83;
    payload[2] = flag;
    new DataView(payload.buffer).setUint32(3, data.length);
    payload.set(data, HEADER_SIZE);

    outputCanvas = embedPayload(coverSource, payload);
    const imageUrl = outputCanvas.toDataURL('image/png');

    message.className = 'msg ok';
    message.textContent =
      `Pesan tersembunyi (${data.length} byte` +
      `${flag ? ', terenkripsi' : ''}). Simpan sebagai PNG.`;

    const preview = new Image();
    preview.src = imageUrl;
    preview.alt = 'Gambar berisi pesan tersembunyi';
    $('encOut').textContent = '';
    $('encOut').appendChild(preview);

    $('dl').href = imageUrl;
    $('dl').hidden = false;
    $('mapBtn').hidden = false;
    $('map').hidden = true;
  } catch (error) {
    message.className = 'msg err';
    message.textContent = error.message;
  }

  updateHideForm();
});

$('mapBtn').addEventListener('click', () => {
  if (!outputCanvas) return;

  if ($('map').hidden) {
    drawLSBMap(outputCanvas);
    $('map').hidden = false;
    $('mapBtn').textContent = 'Sembunyikan peta LSB';
  } else {
    $('map').hidden = true;
    $('mapBtn').textContent = 'Lihat peta LSB';
  }
});

/* ============ UI ekstrak ============ */
let extractedText = '';
let selectedStegoFile = null;

function resetExtractOutput() {
  extractedText = '';
  $('decMsg').textContent = '';
  $('decMsg').className = 'msg';
  $('decOut').textContent = '';
  $('copy').hidden = true;
  $('copy').textContent = 'Salin teks';
}

$('stego').addEventListener('change', () => {
  selectedStegoFile = $('stego').files[0] || null;
  $('dec').disabled = !selectedStegoFile;
  resetExtractOutput();
});

async function handleExtractFile(file) {
  selectedStegoFile = file;
  $('dec').disabled = false;
  resetExtractOutput();
}

$('dec').addEventListener('click', async () => {
  const message = $('decMsg');
  const output = $('decOut');
  resetExtractOutput();
  message.className = 'msg err';

  try {
    const file = selectedStegoFile;
    if (!file) throw new Error('Pilih gambar PNG terlebih dahulu.');

    const { canvas, original } = await loadImage(file);
    const readBit = createBitReader(original.data);

    if (readBit() !== 76 || readBit() !== 83) {
      throw new Error(
        'Tidak ditemukan pesan LSB. Pastikan memakai PNG hasil aplikasi ini, bukan JPG atau tangkapan layar.',
      );
    }

    const flag = readBit();
    if (flag !== 0 && flag !== 1) {
      throw new Error('Penanda pesan tidak valid.');
    }

    const length =
      ((readBit() << 24) |
        (readBit() << 16) |
        (readBit() << 8) |
        readBit()) >>> 0;

    if (length > getCapacity(canvas)) {
      throw new Error(
        'Panjang pesan tidak valid. Gambar mungkin telah diubah.',
      );
    }

    let extracted = new Uint8Array(length);
    for (let i = 0; i < length; i += 1) {
      extracted[i] = readBit();
    }

    if (flag === 1) {
      if (!$('pw2').value) {
        throw new Error('Pesan ini terenkripsi. Masukkan kata sandi.');
      }
      extracted = await decryptBytes(extracted, $('pw2').value);
    }

    extractedText = decoder.decode(extracted);
    message.className = 'msg ok';
    message.textContent =
      `Pesan ditemukan (${extracted.length} byte):`;

    const result = document.createElement('div');
    result.className = 'result';
    result.textContent = extractedText;
    output.appendChild(result);
    $('copy').hidden = false;
  } catch (error) {
    message.textContent = error.message;
  }
});

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(extractedText);
    $('copy').textContent = 'Tersalin';
  } catch {
    $('copy').textContent = 'Gagal menyalin, salin manual';
  }
});
