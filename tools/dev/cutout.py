"""cutout.py <hero> <width> <out.png> [ss]: the figure from a card, without its background. Used for the story scenes."""
import sys, os, time; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/ill', H + '/tools']
name, w, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; ss = float(sys.argv[4]) if len(sys.argv) > 4 else 1; sys.argv = ['x']; os.chdir(H + '/ill'); t = time.time()
if name == 'ragna':
    import ragna_card as M, numpy as np; from ill import *
    (x0, y0, z), W, Hh = M.crop_view('card'); S = w / W; new = lambda: Art(W, Hh, S * ss, (x0, y0, z)); A = new(); M.paint(A); M.front(A); fig = down(A, ss); B = new(); M.spear(B, (560, 1540), (986, 432)); sp = down(B, ss)
    fig = edge_light(fig, S, ((.80, -.60, 1.0), (-.80, -.60, .85)), 7.5, 30, op=1.0, gop=.60, seed=2, bottom=(1180 - y0, 1330 - y0)); sp = edge_light(sp, S, ((1, -.4, .8), (-1, -.4, .5)), 1.8, 8, op=.8, sm=3)
    a = fig[..., 3:]; im = np.dstack([fig[..., :3] + sp[..., :3] * (1 - a), a[..., 0] + sp[..., 3] * (1 - a[..., 0])])
else:
    import build; from build import save, light_up; im = build.render(name, 'card', w, ss, fig_only=True)
import cv2, numpy as np
im = np.clip(im, 0, 1); al = np.maximum(im[..., 3:], 1e-4); im = np.dstack([np.clip(im[..., :3] / al, 0, 1) * (al > 1e-3), im[..., 3]]); cv2.imwrite(out, (im[:, :, [2, 1, 0, 3]] * 255 + .5).astype(np.uint8)); print(name, im.shape, '%.1fs' % (time.time() - t))
