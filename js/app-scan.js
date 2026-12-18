'use strict';
/* MySimpleDesk: photo scanning shared by the app and the page clients use to send documents.
   Finds the document in a photo (its four corners), straightens and crops it, and runs the live camera that draws a border round the document
   before the photo is taken. Nothing here needs the rest of the app: the toast and the touch checks are used only if they exist. */
function scIsImg(f) {
  return /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || '');
}
function scCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
/* decode a photo (turned the right way up) onto a canvas of at most 2400 px */
function scLoad(file) {
  return new Promise(function (res, rej) {
    var fin = function (src, w, h) {
      var k = Math.min(1, 2400 / Math.max(w, h)),
        cv = scCanvas(w * k, h * k),
        cx = cv.getContext('2d');
      cx.fillStyle = '#fff';
      cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(src, 0, 0, cv.width, cv.height);
      res(cv);
    };
    var viaImg = function () {
      var im = new Image(),
        u = URL.createObjectURL(file);
      im.onload = function () {
        URL.revokeObjectURL(u);
        fin(im, im.naturalWidth, im.naturalHeight);
      };
      im.onerror = function () {
        URL.revokeObjectURL(u);
        rej(new Error('decode'));
      };
      im.src = u;
    };
    if (window.createImageBitmap) {
      createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bm) {
        fin(bm, bm.width, bm.height);
        if (bm.close) bm.close();
      }, viaImg);
    } else viaImg();
  });
}
function scBlur(L, w, h) {
  var o = new Float32Array(L.length),
    x,
    y,
    xx,
    yy,
    s,
    c;
  for (y = 0; y < h; y++)
    for (x = 0; x < w; x++) {
      s = 0;
      c = 0;
      for (yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++)
        for (xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
          s += L[yy * w + xx];
          c++;
        }
      o[y * w + x] = s / c;
    }
  return o;
}
/* grow (max) or shrink (min) a 0/1 mask by r pixels, one direction at a time */
function scMorph(m, w, h, r, max) {
  var a = new Uint8Array(m.length),
    b = new Uint8Array(m.length),
    x,
    y,
    k,
    v;
  for (y = 0; y < h; y++)
    for (x = 0; x < w; x++) {
      v = max ? 0 : 1;
      for (k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) {
        if (max) {
          if (m[y * w + k]) {
            v = 1;
            break;
          }
        } else if (!m[y * w + k]) {
          v = 0;
          break;
        }
      }
      a[y * w + x] = v;
    }
  for (y = 0; y < h; y++)
    for (x = 0; x < w; x++) {
      v = max ? 0 : 1;
      for (k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) {
        if (max) {
          if (a[k * w + x]) {
            v = 1;
            break;
          }
        } else if (!a[k * w + x]) {
          v = 0;
          break;
        }
      }
      b[y * w + x] = v;
    }
  return b;
}
function scHull(pts) {
  pts.sort(function (a, b) {
    return a[0] - b[0] || a[1] - b[1];
  });
  var cross = function (o, a, b) {
      return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    },
    lo = [],
    up = [],
    i;
  for (i = 0; i < pts.length; i++) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop();
    lo.push(pts[i]);
  }
  for (i = pts.length - 1; i >= 0; i--) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop();
    up.push(pts[i]);
  }
  up.pop();
  lo.pop();
  return lo.concat(up);
}
function scArea(p) {
  var s = 0,
    i,
    j;
  for (i = 0; i < p.length; i++) {
    j = (i + 1) % p.length;
    s += p[i][0] * p[j][1] - p[j][0] * p[i][1];
  }
  return Math.abs(s) / 2;
}
/* reduce a convex outline to its 4 corners by dropping the vertex that matters least, again and again */
function scFour(h) {
  var p = h.slice();
  while (p.length > 4) {
    var mi = 0,
      ma = 1e18,
      i,
      a,
      b,
      c,
      ar;
    for (i = 0; i < p.length; i++) {
      a = p[(i + p.length - 1) % p.length];
      b = p[i];
      c = p[(i + 1) % p.length];
      ar = Math.abs((a[0] - c[0]) * (b[1] - a[1]) - (a[0] - b[0]) * (c[1] - a[1])) / 2;
      if (ar < ma) {
        ma = ar;
        mi = i;
      }
    }
    p.splice(mi, 1);
  }
  return p;
}
/* straighten the outline: for each side of the rough quad, fit a line through the edge pixels along that side (ignoring the ends,
   which are the corners), move it out half a pixel (edge pixels are the sheet's outermost pixels, not its edge), and cross neighbouring
   lines. Returns null when a side has too few points or a corner moves a lot, so the rough quad is used as before. */
function scRefine(quad, edge) {
  var cx = 0,
    cy = 0,
    i;
  quad.forEach(function (pt) {
    cx += pt[0] / 4;
    cy += pt[1] / 4;
  });
  var lines = [];
  for (var s = 0; s < 4; s++) {
    var a = quad[s],
      b = quad[(s + 1) % 4],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy);
    if (len < 12) return null;
    var ux = dx / len,
      uy = dy / len,
      nx = -uy,
      ny = ux,
      tol = Math.max(2.5, 0.03 * len),
      n = 0,
      mx = 0,
      my = 0,
      pts = [];
    for (i = 0; i < edge.length; i++) {
      var rx = edge[i][0] - a[0],
        ry = edge[i][1] - a[1],
        t = (rx * ux + ry * uy) / len;
      if (t > 0.1 && t < 0.9 && Math.abs(rx * nx + ry * ny) < tol) pts.push(edge[i]);
    }
    n = pts.length;
    if (n < Math.max(8, len * 0.35)) return null;
    for (i = 0; i < n; i++) {
      mx += pts[i][0];
      my += pts[i][1];
    }
    mx /= n;
    my /= n;
    var sxx = 0,
      sxy = 0,
      syy = 0;
    for (i = 0; i < n; i++) {
      var qx = pts[i][0] - mx,
        qy = pts[i][1] - my;
      sxx += qx * qx;
      sxy += qx * qy;
      syy += qy * qy;
    }
    var ang = 0.5 * Math.atan2(2 * sxy, sxx - syy),
      ddx = Math.cos(ang),
      ddy = Math.sin(ang),
      onx = -ddy,
      ony = ddx;
    if ((mx - cx) * onx + (my - cy) * ony < 0) {
      onx = -onx;
      ony = -ony;
    }
    lines.push({ x: mx + onx * 0.5, y: my + ony * 0.5, dx: ddx, dy: ddy });
  }
  var out = [],
    diag = Math.hypot(quad[2][0] - quad[0][0], quad[2][1] - quad[0][1]);
  for (var c = 0; c < 4; c++) {
    var L1 = lines[(c + 3) % 4],
      L2 = lines[c],
      det = L1.dx * -L2.dy - L1.dy * -L2.dx;
    if (Math.abs(det) < 0.2) return null;
    var tt = ((L2.x - L1.x) * -L2.dy - (L2.y - L1.y) * -L2.dx) / det,
      pt = [L1.x + tt * L1.dx, L1.y + tt * L1.dy];
    if (Math.hypot(pt[0] - quad[c][0], pt[1] - quad[c][1]) > 0.08 * diag) return null;
    out.push(pt);
  }
  return out;
}
/* find the document in a photo: returns its 4 corners (top-left, top-right, bottom-right, bottom-left) in photo pixels, or null when no clear document is found */
/* the border is placed a little outside the sheet (about 3% of its shorter side), so nothing at the very edge, such as a title or a signature, is cut off.
   Each side is moved straight out and neighbouring sides are crossed again for the new corners; the result stays inside the picture. */
function scPad(quad, W, H) {
  var d = function (a, b) {
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    },
    cx = 0,
    cy = 0,
    i;
  quad.forEach(function (pt) {
    cx += pt[0];
    cy += pt[1];
  });
  cx /= 4;
  cy /= 4;
  var wd = (d(quad[0], quad[1]) + d(quad[3], quad[2])) / 2,
    ht = (d(quad[0], quad[3]) + d(quad[1], quad[2])) / 2,
    pad = 0.03 * Math.min(wd, ht),
    lines = [];
  for (i = 0; i < 4; i++) {
    var a = quad[i],
      b = quad[(i + 1) % 4],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy) || 1,
      nx = dy / len,
      ny = -dx / len;
    /* the normal that points away from the middle of the sheet */
    if (nx * (a[0] - cx) + ny * (a[1] - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    lines.push([a[0] + nx * pad, a[1] + ny * pad, dx, dy]);
  }
  var out = [];
  for (i = 0; i < 4; i++) {
    var L1 = lines[(i + 3) % 4],
      L2 = lines[i],
      den = L1[2] * L2[3] - L1[3] * L2[2];
    if (Math.abs(den) < 1e-9) return quad;
    var t = ((L2[0] - L1[0]) * L2[3] - (L2[1] - L1[1]) * L2[2]) / den;
    out.push([Math.max(0, Math.min(W, L1[0] + L1[2] * t)), Math.max(0, Math.min(H, L1[1] + L1[3] * t))]);
  }
  return out;
}
function scDetect(src, maxSide) {
  try {
    var k = Math.min(1, (maxSide || 480) / Math.max(src.width, src.height)),
      w = Math.max(8, Math.round(src.width * k)),
      h = Math.max(8, Math.round(src.height * k)),
      sm = scCanvas(w, h),
      sx = sm.getContext('2d');
    sx.drawImage(src, 0, 0, w, h);
    var d = sx.getImageData(0, 0, w, h).data,
      n = w * h,
      L = new Float32Array(n),
      i;
    for (i = 0; i < n; i++) L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    L = scBlur(scBlur(L, w, h), w, h);
    /* paper is brighter than what is behind it: split the brightness at the best threshold (Otsu) */
    var hist = new Array(256).fill(0),
      sum = 0,
      wB = 0,
      sB = 0,
      best = -1,
      thr = 128,
      wF,
      mB,
      mF,
      v,
      gap = 0;
    for (i = 0; i < n; i++) hist[Math.min(255, L[i] | 0)]++;
    for (i = 0; i < 256; i++) sum += i * hist[i];
    for (i = 0; i < 256; i++) {
      wB += hist[i];
      if (!wB) continue;
      wF = n - wB;
      if (!wF) break;
      sB += i * hist[i];
      mB = sB / wB;
      mF = (sum - sB) / wF;
      v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) {
        best = v;
        thr = i;
        gap = mF - mB;
      }
    }
    if (gap < 22) return null;
    var m = new Uint8Array(n);
    for (i = 0; i < n; i++) m[i] = L[i] > thr ? 1 : 0;
    m = scMorph(scMorph(m, w, h, 3, true), w, h, 3, false); /* close the gaps left by printed text */
    var lab = new Int32Array(n),
      q = new Int32Array(n),
      cur = 0,
      bestLab = 0,
      bestN = 0,
      head,
      tail,
      p,
      x,
      y,
      cnt;
    for (i = 0; i < n; i++) {
      if (!m[i] || lab[i]) continue;
      cur++;
      head = 0;
      tail = 0;
      q[tail++] = i;
      lab[i] = cur;
      cnt = 0;
      while (head < tail) {
        p = q[head++];
        cnt++;
        x = p % w;
        y = (p - x) / w;
        if (x > 0 && m[p - 1] && !lab[p - 1]) {
          lab[p - 1] = cur;
          q[tail++] = p - 1;
        }
        if (x < w - 1 && m[p + 1] && !lab[p + 1]) {
          lab[p + 1] = cur;
          q[tail++] = p + 1;
        }
        if (y > 0 && m[p - w] && !lab[p - w]) {
          lab[p - w] = cur;
          q[tail++] = p - w;
        }
        if (y < h - 1 && m[p + w] && !lab[p + w]) {
          lab[p + w] = cur;
          q[tail++] = p + w;
        }
      }
      if (cnt > bestN) {
        bestN = cnt;
        bestLab = cur;
      }
    }
    var frac = bestN / n;
    if (frac < 0.12 || frac > 0.97) return null;
    var edge = [];
    for (i = 0; i < n; i++) {
      if (lab[i] !== bestLab) continue;
      x = i % w;
      y = (i - x) / w;
      if (
        x === 0 ||
        y === 0 ||
        x === w - 1 ||
        y === h - 1 ||
        lab[i - 1] !== bestLab ||
        lab[i + 1] !== bestLab ||
        lab[i - w] !== bestLab ||
        lab[i + w] !== bestLab
      )
        edge.push([x, y]);
    }
    var hull = scHull(edge);
    if (hull.length < 4) return null;
    var quad = scFour(hull),
      ha = scArea(hull),
      qa = scArea(quad);
    if (qa < 0.82 * ha) return null; /* not a straight-sided sheet (crumpled or curved): do not guess */
    /* corners in the order top-left, top-right, bottom-right, bottom-left */
    var ti = 0,
      bs = 1e18;
    for (i = 0; i < 4; i++) {
      if (quad[i][0] + quad[i][1] < bs) {
        bs = quad[i][0] + quad[i][1];
        ti = i;
      }
    }
    quad = [quad[ti], quad[(ti + 1) % 4], quad[(ti + 2) % 4], quad[(ti + 3) % 4]];
    if (
      (quad[1][0] - quad[0][0]) * (quad[3][1] - quad[0][1]) -
        (quad[1][1] - quad[0][1]) * (quad[3][0] - quad[0][0]) <
      0
    )
      quad = [quad[0], quad[3], quad[2], quad[1]];
    var dist = function (a, b) {
        return Math.hypot(a[0] - b[0], a[1] - b[1]);
      },
      e = [dist(quad[0], quad[1]), dist(quad[1], quad[2]), dist(quad[2], quad[3]), dist(quad[3], quad[0])];
    if (Math.min.apply(null, e) < 0.15 * Math.max.apply(null, e)) return null;
    if (scArea(quad) > 0.95 * n) return null; /* the whole frame is not a document cut out of a background */
    /* the four outline points picked above sit just inside the sheet: fit a straight line along each side and use where
       the lines cross as the corners, which lands on the real corners to within a pixel or two */
    var fit = scRefine(quad, edge);
    if (fit)
      return scPad(
        fit.map(function (pt) {
          return [pt[0] / k, pt[1] / k];
        }),
        src.width,
        src.height
      );
    var cx = 0,
      cy = 0;
    quad.forEach(function (pt) {
      cx += pt[0];
      cy += pt[1];
    });
    cx /= 4;
    cy /= 4;
    return scPad(
      quad.map(function (pt) {
        return [(cx + (pt[0] - cx) * 0.996) / k, (cy + (pt[1] - cy) * 0.996) / k];
      }),
      src.width,
      src.height
    );
  } catch (e) {
    return null;
  }
}
/* solve the 8 numbers that map a rectangle onto the 4 corners (a perspective transform) */
function scSolve(A, b) {
  var n = b.length,
    i,
    j,
    k,
    t,
    f;
  for (i = 0; i < n; i++) {
    A[i].push(b[i]);
  }
  for (i = 0; i < n; i++) {
    k = i;
    for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j;
    t = A[i];
    A[i] = A[k];
    A[k] = t;
    if (Math.abs(A[i][i]) < 1e-12) return null;
    for (j = i + 1; j < n; j++) {
      f = A[j][i] / A[i][i];
      for (k = i; k <= n; k++) A[j][k] -= f * A[i][k];
    }
  }
  var x = new Array(n);
  for (i = n - 1; i >= 0; i--) {
    t = A[i][n];
    for (j = i + 1; j < n; j++) t -= A[i][j] * x[j];
    x[i] = t / A[i][i];
  }
  return x;
}
function scScale(src, maxSide) {
  var k = Math.min(1, maxSide / Math.max(src.width, src.height)),
    c = scCanvas(src.width * k, src.height * k),
    x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
/* cut the document out of the photo and straighten it */
function scWarp(src, q, maxSide) {
  var dist = function (a, b) {
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    },
    W = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2,
    H = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2,
    k = Math.min(1, maxSide / Math.max(W, H));
  W = Math.max(2, Math.round(W * k));
  H = Math.max(2, Math.round(H * k));
  var D = [
      [0, 0],
      [W, 0],
      [W, H],
      [0, H]
    ],
    A = [],
    b = [],
    i;
  for (i = 0; i < 4; i++) {
    var u = D[i][0],
      v = D[i][1],
      x = q[i][0],
      y = q[i][1];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]);
    b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]);
    b.push(y);
  }
  var s = scSolve(A, b);
  if (!s) return scScale(src, maxSide);
  var sw = src.width,
    sh = src.height,
    sd = src.getContext('2d').getImageData(0, 0, sw, sh).data,
    out = scCanvas(W, H),
    ox = out.getContext('2d'),
    od = ox.createImageData(W, H),
    o = od.data,
    xx,
    yy,
    den,
    fx,
    fy,
    x0,
    y0,
    dx,
    dy,
    p0,
    p1,
    p2,
    p3,
    c,
    t;
  for (yy = 0; yy < H; yy++)
    for (xx = 0; xx < W; xx++) {
      den = s[6] * (xx + 0.5) + s[7] * (yy + 0.5) + 1;
      fx = (s[0] * (xx + 0.5) + s[1] * (yy + 0.5) + s[2]) / den - 0.5;
      fy = (s[3] * (xx + 0.5) + s[4] * (yy + 0.5) + s[5]) / den - 0.5;
      if (fx < 0) fx = 0;
      else if (fx > sw - 1.001) fx = sw - 1.001;
      if (fy < 0) fy = 0;
      else if (fy > sh - 1.001) fy = sh - 1.001;
      x0 = fx | 0;
      y0 = fy | 0;
      dx = fx - x0;
      dy = fy - y0;
      p0 = (y0 * sw + x0) * 4;
      p1 = p0 + 4;
      p2 = p0 + sw * 4;
      p3 = p2 + 4;
      t = (yy * W + xx) * 4;
      for (c = 0; c < 3; c++)
        o[t + c] =
          (sd[p0 + c] * (1 - dx) + sd[p1 + c] * dx) * (1 - dy) +
          (sd[p2 + c] * (1 - dx) + sd[p3 + c] * dx) * dy;
      o[t + 3] = 255;
    }
  ox.putImageData(od, 0, 0);
  return out;
}

/* auto brighten: a photo taken in poor light comes out grey, so stretch the brightness until the paper is white.
   The paper is the brightest large area, so its brightness (the 90th percentile) is mapped to white and the darkest bit to black. The same
   stretch is used on red, green and blue so colours stay true. A page that is already bright is left alone, and the stretch is capped. */
/* the colour choice for a page: grey (shades of grey) or bw (black ink on white paper; each spot is compared with the paper round it, so shadows do not turn black) */
function scFilter(c, mode) {
  if (mode !== 'grey' && mode !== 'bw') return;
  try {
    var w = c.width,
      h = c.height,
      x = c.getContext('2d'),
      im = x.getImageData(0, 0, w, h),
      d = im.data,
      n = w * h,
      i,
      bl = null;
    if (mode === 'bw') {
      var sw = Math.max(1, Math.round(w / 24)),
        sh = Math.max(1, Math.round(h / 24)),
        sm = scCanvas(sw, sh),
        sx = sm.getContext('2d');
      sx.imageSmoothingQuality = 'high';
      sx.drawImage(c, 0, 0, sw, sh);
      var big = scCanvas(w, h),
        bx = big.getContext('2d');
      bx.imageSmoothingQuality = 'high';
      bx.drawImage(sm, 0, 0, w, h);
      bl = bx.getImageData(0, 0, w, h).data;
    }
    for (i = 0; i < n * 4; i += 4) {
      var g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
      if (bl) {
        var loc = bl[i] * 0.299 + bl[i + 1] * 0.587 + bl[i + 2] * 0.114;
        g = g > loc * 0.86 ? 255 : 0;
      }
      d[i] = d[i + 1] = d[i + 2] = g;
    }
    x.putImageData(im, 0, 0);
  } catch (e) {}
}
function scBrighten(c) {
  try {
    var w = c.width,
      h = c.height,
      x = c.getContext('2d'),
      im = x.getImageData(0, 0, w, h),
      d = im.data,
      n = w * h,
      hist = new Uint32Array(256),
      cnt = 0,
      i;
    for (i = 0; i < n; i += 3) {
      hist[(d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0]++;
      cnt++;
    }
    var acc = 0,
      lo = 0,
      hi = 255,
      gotLo = false;
    for (i = 0; i < 256; i++) {
      acc += hist[i];
      if (!gotLo && acc >= cnt * 0.02) {
        lo = i;
        gotLo = true;
      }
      if (acc >= cnt * 0.9) {
        hi = i;
        break;
      }
    }
    lo = Math.min(lo, hi * 0.5);
    if ((hi >= 238 && lo <= 30) || hi - lo < 30) return false;
    var s = Math.min(2.6, 250 / (hi - lo)),
      lut = new Uint8ClampedArray(256);
    for (i = 0; i < 256; i++) lut[i] = Math.round((i - lo) * s);
    for (i = 0; i < n * 4; i += 4) {
      d[i] = lut[d[i]];
      d[i + 1] = lut[d[i + 1]];
      d[i + 2] = lut[d[i + 2]];
    }
    x.putImageData(im, 0, 0);
    return true;
  } catch (e) {
    return false;
  }
}
/* a photo cropped to the document (straightened) and brightened, as a JPEG file; the whole photo, brightened, when no clear document is found */
function scCropFile(file) {
  return scLoad(file).then(
    function (cv) {
      var q = scDetect(cv),
        out = q ? scWarp(cv, q, 2400) : cv;
      scBrighten(out);
      return new Promise(function (res) {
        out.toBlob(
          function (b) {
            res(b ? new File([b], 'document.jpg', { type: 'image/jpeg' }) : file);
          },
          'image/jpeg',
          0.9
        );
      });
    },
    function () {
      return file;
    }
  );
}

/* ---------- live camera: the phone's own camera app cannot show where the document is, so when a photo of a document is asked for,
   this camera opens instead. It draws a green border round the document it finds (the part that will be saved), and the shutter
   hands the photo to the same scan, crop and PDF steps as before. If the camera cannot be opened here, the phone's camera app is used as before. ---------- */
var camSt = null;
function camTouch() {
  return !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
}
/* the camera's look: added to the page the first time the camera opens, so every page that uses it looks the same */
function camStyle() {
  if (document.getElementById('camCss')) return;
  var s = document.createElement('style');
  s.id = 'camCss';
  s.textContent =
    '#camOv{position:fixed;inset:0;z-index:100000;background:#000}' +
    '#camVid{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}' +
    '#camLine{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
    '#camTop{position:absolute;top:0;left:0;right:0;padding:max(12px,env(safe-area-inset-top)) 16px 12px;background:rgba(0,0,0,.6);color:#fff;font:600 15px/1.35 system-ui,sans-serif;text-align:center}' +
    '#camBar{position:absolute;bottom:0;left:0;right:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px max(18px,env(safe-area-inset-bottom));background:rgba(0,0,0,.6)}' +
    '#camBar button.cb{min-width:96px;min-height:44px;padding:8px 14px;border-radius:10px;background:rgba(255,255,255,.14);color:#fff;border:1.5px solid rgba(255,255,255,.45);font:600 16px system-ui,sans-serif;cursor:pointer}' +
    '#camAuto{position:absolute;top:calc(max(12px,env(safe-area-inset-top)) + 62px);right:12px;min-height:40px;padding:6px 14px;border-radius:20px;background:rgba(0,0,0,.6);color:#fff;border:1.5px solid rgba(255,255,255,.55);font:600 14px system-ui,sans-serif;cursor:pointer}' +
    '#camShot{width:74px;height:74px;border-radius:50%;border:5px solid #fff;background:#2ecc71;box-shadow:0 0 0 3px rgba(0,0,0,.35);cursor:pointer;padding:0}' +
    '#camShot:active{transform:scale(.93)}';
  document.head.appendChild(s);
}
function camOk() {
  return !!(
    navigator.mediaDevices &&
    navigator.mediaDevices.getUserMedia &&
    window.DataTransfer &&
    window.isSecureContext &&
    camTouch() &&
    !window.CD_NOCAM
  );
}
function camClose() {
  if (!camSt) return;
  clearInterval(camSt.timer);
  try {
    camSt.stream &&
      camSt.stream.getTracks().forEach(function (t) {
        t.stop();
      });
  } catch (e) {}
  document.removeEventListener('keydown', camSt.key);
  var o = document.getElementById('camOv');
  if (o) o.remove();
  window.__camQuad = null;
  camSt = null;
}
/* Auto: the photo is taken by itself when the page has been held still for about a second (as in WhatsApp). Manual: only the round button takes it. The choice is remembered. */
function camAutoGet() {
  try {
    return localStorage.getItem('cdCamAuto') !== '0';
  } catch (e) {
    return true;
  }
}
function camAutoShow(st) {
  var b = document.getElementById('camAuto');
  if (b) b.textContent = st.auto ? 'Auto' : 'Manual';
}
function camOpen(inp, fallback) {
  camClose();
  camStyle();
  var o = document.createElement('div');
  o.id = 'camOv';
  o.setAttribute('role', 'dialog');
  o.setAttribute('aria-modal', 'true');
  o.setAttribute('aria-label', 'Camera');
  o.innerHTML =
    '<video id="camVid" autoplay playsinline muted></video><canvas id="camLine"></canvas><div id="camTop" role="status">Opening the camera…</div><button type="button" id="camAuto" data-camauto="1"></button><div id="camBar"><button type="button" class="cb" data-camx="1">Cancel</button><button type="button" id="camShot" data-camshot="1" aria-label="Take the photo"></button><button type="button" class="cb" data-camnative="1" id="camRight">Phone camera</button></div>';
  document.body.appendChild(o);
  var vid = o.querySelector('#camVid'),
    st = {
      inp: inp,
      fallback: fallback,
      stream: null,
      timer: 0,
      quad: null,
      miss: 0,
      auto: camAutoGet(),
      still: 0,
      multi: inp.hasAttribute && inp.hasAttribute('data-multi'),
      files: [],
      needMove: false,
      vid: vid,
      cv: o.querySelector('#camLine'),
      top: o.querySelector('#camTop'),
      work: null,
      key: function (e) {
        if (e.key === 'Escape') {
          camClose();
          if (inp.remove) inp.remove();
        }
      }
    };
  camSt = st;
  camAutoShow(st);
  document.addEventListener('keydown', st.key);
  navigator.mediaDevices
    .getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false
    })
    .then(
      function (stream) {
        if (camSt !== st) {
          stream.getTracks().forEach(function (t) {
            t.stop();
          });
          return;
        }
        st.stream = stream;
        vid.srcObject = stream;
        var p = vid.play();
        if (p && p.catch) p.catch(function () {});
        st.timer = setInterval(function () {
          camScan(st);
        }, 220);
      },
      function () {
        if (camSt !== st) return;
        camClose();
        if (typeof toast === 'function')
          toast('The camera could not be opened here, so the phone camera is used instead.');
        fallback();
      }
    );
}
/* look at the picture the camera sees now, find the document, and draw its border */
function camScan(st) {
  var vid = st.vid,
    cv = st.cv,
    vw = vid.videoWidth,
    vh = vid.videoHeight;
  if (!vw || !vh || camSt !== st) return;
  var w = 480,
    h = Math.max(8, Math.round((480 * vh) / vw));
  if (!st.work || st.work.width !== w || st.work.height !== h) st.work = scCanvas(w, h);
  st.work.getContext('2d').drawImage(vid, 0, 0, w, h);
  var q = null;
  try {
    q = scDetect(st.work, 480);
  } catch (e) {}
  var prev = st.quad;
  if (q) {
    st.miss = 0;
    st.quad = st.quad
      ? q.map(function (pt, i) {
          return [pt[0] * 0.65 + st.quad[i][0] * 0.35, pt[1] * 0.65 + st.quad[i][1] * 0.35];
        })
      : q;
  } else if (++st.miss > 3) st.quad = null;
  window.__camQuad = st.quad;
  /* steady = every corner moved less than 1.5% of the width since the last look */
  if (
    st.quad &&
    prev &&
    st.quad.every(function (pt, i) {
      return Math.abs(pt[0] - prev[i][0]) + Math.abs(pt[1] - prev[i][1]) < w * 0.015;
    })
  )
    st.still++;
  else st.still = 0;
  if (st.needMove) {
    /* after a page is taken, wait until the paper is moved away or changed, so the same page is not taken twice */
    var moved =
      !st.quad ||
      !prev ||
      st.quad.some(function (pt, i) {
        return Math.abs(pt[0] - prev[i][0]) + Math.abs(pt[1] - prev[i][1]) > w * 0.04;
      });
    if (moved) st.needMove = false;
    st.still = 0;
  }
  if (st.auto && st.still >= 5 && !st.needMove) {
    st.still = 0;
    camShoot();
    return;
  }
  var W = cv.clientWidth,
    H = cv.clientHeight,
    dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  var x = cv.getContext('2d'),
    s = Math.min(W / vw, H / vh),
    ox = (W - vw * s) / 2,
    oy = (H - vh * s) / 2;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W, H);
  if (st.quad) {
    var pts = st.quad.map(function (pt) {
      return [ox + (pt[0] / w) * vw * s, oy + (pt[1] / h) * vh * s];
    });
    x.beginPath();
    pts.forEach(function (pt, i) {
      if (i) x.lineTo(pt[0], pt[1]);
      else x.moveTo(pt[0], pt[1]);
    });
    x.closePath();
    x.fillStyle = 'rgba(120,230,170,.07)';
    x.fill();
    x.lineWidth = 1.5;
    x.strokeStyle = 'rgba(150,240,190,.9)';
    x.lineJoin = 'round';
    x.stroke();
    x.fillStyle = 'rgba(150,240,190,.95)';
    pts.forEach(function (pt) {
      x.beginPath();
      x.arc(pt[0], pt[1], 3.5, 0, 6.2832);
      x.fill();
    });
    st.top.textContent =
      (st.files.length ? st.files.length + (st.files.length === 1 ? ' page' : ' pages') + ' scanned. ' : '') +
      (st.needMove
        ? 'Now show the next page.'
        : st.auto
          ? 'Document found. Hold still and it is scanned by itself.'
          : 'Document found. Press the green button to scan the part inside the border.');
  } else
    st.top.textContent =
      'Hold the phone over the document, on a plain surface, so the whole page is in view.';
}
/* the right-hand button: "Phone camera" until a page has been scanned, then "Done" with the page count */
function camMultiShow(st) {
  var b = document.getElementById('camRight'),
    sh = document.getElementById('camShot');
  if (!b) return;
  if (st.files.length) {
    b.textContent = 'Done · ' + st.files.length + (st.files.length === 1 ? ' page' : ' pages');
    b.setAttribute('data-camdone', '1');
    b.removeAttribute('data-camnative');
    b.style.background = '#2ecc71';
    b.style.color = '#08301b';
    if (sh) sh.setAttribute('aria-label', 'Scan the next page');
  }
}
function camDone() {
  var st = camSt;
  if (!st || !st.files.length) return;
  var files = st.files,
    inp = st.inp,
    fb = st.fallback;
  camClose();
  try {
    var dt = new DataTransfer();
    files.forEach(function (f) {
      dt.items.add(f);
    });
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  } catch (e) {
    fb();
  }
}
function camShoot() {
  var st = camSt;
  if (!st || !st.vid.videoWidth) return;
  var c = document.createElement('canvas');
  c.width = st.vid.videoWidth;
  c.height = st.vid.videoHeight;
  c.getContext('2d').drawImage(st.vid, 0, 0);
  c.toBlob(
    function (b) {
      if (!b) {
        if (typeof toast === 'function') toast('Could not take the photo. Try again.');
        return;
      }
      var f = new File([b], 'photo-' + Date.now() + '.jpg', { type: 'image/jpeg' }),
        inp = st.inp,
        fb = st.fallback;
      if (st.multi) {
        /* stay in the camera: keep this page, show a count, and wait for the next page or Done */
        st.files.push(f);
        st.needMove = true;
        st.still = 0;
        camMultiShow(st);
        var fl = document.createElement('div');
        fl.style.cssText =
          'position:absolute;inset:0;background:#fff;opacity:.7;pointer-events:none;transition:opacity .25s';
        document.getElementById('camOv').appendChild(fl);
        setTimeout(function () {
          fl.style.opacity = '0';
        }, 30);
        setTimeout(function () {
          fl.remove();
        }, 320);
        return;
      }
      camClose();
      try {
        var dt = new DataTransfer();
        dt.items.add(f);
        inp.files = dt.files;
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (e) {
        fb();
      }
    },
    'image/jpeg',
    0.92
  );
}
/* every "take a photo" button in the app makes a camera file box and clicks it: when that box asks for the camera, open the live camera instead */
(function () {
  var orig = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    var inp = this;
    if (inp.type === 'file' && inp.hasAttribute('capture') && camOk()) {
      camOpen(inp, function () {
        orig.call(inp);
      });
      return;
    }
    return orig.apply(this, arguments);
  };
})();
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest || !t.closest('#camOv')) return;
  if (t.closest('[data-camdone]')) camDone();
  else if (t.closest('[data-camauto]')) {
    if (camSt) {
      camSt.auto = !camSt.auto;
      camSt.still = 0;
      camAutoShow(camSt);
      try {
        localStorage.setItem('cdCamAuto', camSt.auto ? '1' : '0');
      } catch (e) {}
    }
  } else if (t.closest('[data-camshot]')) camShoot();
  else if (t.closest('[data-camnative]')) {
    var st = camSt;
    if (st) {
      camClose();
      st.fallback();
    }
  } else if (t.closest('[data-camx]')) {
    var s2 = camSt;
    camClose();
    if (s2 && s2.inp && s2.inp.remove) s2.inp.remove();
  }
});
