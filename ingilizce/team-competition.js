(() => {
  'use strict';

  const escaped = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const approvedPapi = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGNsYXNzPSJwaS1zdmciIHZpZXdCb3g9IjAgMCA0MDAgNDQwIiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGRlZnM+PHJhZGlhbEdyYWRpZW50IGlkPSJwaWIiIGN4PSIzOCUiIGN5PSIyOCUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNUZFM0Q1Ii8+PHN0b3Agb2Zmc2V0PSIuNTUiIHN0b3AtY29sb3I9IiMyMkJGQjIiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMxMjhFOEYiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0icGl3IiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMURBRkE2Ii8+PHN0b3Agb2Zmc2V0PSIuNyIgc3RvcC1jb2xvcj0iIzE2ODhBMyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzZBNDdFOCIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJwaWMiIHgxPSIwIiB5MT0iMSIgeDI9IjAiIHkyPSIwIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM1QjMzRDYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNBNDdDRkYiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0icGlrIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjRkZDMTREIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjRkY4QTFDIi8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InBpZyIgY3g9IjUwJSIgY3k9IjMwJSIgcj0iNzUlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNENEZGRjYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM4RkU4REEiLz48L3JhZGlhbEdyYWRpZW50PjxjbGlwUGF0aCBpZD0icGlMIj48ZWxsaXBzZSBjeD0iMTY4IiBjeT0iMTg2IiByeD0iMjUiIHJ5PSIyOCIvPjwvY2xpcFBhdGg+PGNsaXBQYXRoIGlkPSJwaVIiPjxlbGxpcHNlIGN4PSIyMzIiIGN5PSIxODYiIHJ4PSIyNSIgcnk9IjI4Ii8+PC9jbGlwUGF0aD48L2RlZnM+PGVsbGlwc2UgY2xhc3M9InAtc2hhZG93IiBjeD0iMjAwIiBjeT0iMzcyIiByeD0iNzgiIHJ5PSIxMSIgZmlsbD0iIzFCMUYzQiIgb3BhY2l0eT0iLjEyIi8+PGcgY2xhc3M9InAtcm9vdCI+PGcgY2xhc3M9InAtdGlsdCI+PGcgc3Ryb2tlPSIjRkY5RjFDIiBzdHJva2Utd2lkdGg9IjgiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSI+PHBhdGggZD0iTTE3NiAzNDUgbC0xMCAxOSBNMTc2IDM0NSBsMCAyMSBNMTc2IDM0NSBsMTAgMTkiLz48cGF0aCBkPSJNMjI0IDM0NSBsLTEwIDE5IE0yMjQgMzQ1IGwwIDIxIE0yMjQgMzQ1IGwxMCAxOSIvPjwvZz48cGF0aCBkPSJNMjMyIDMxOCBDIDI2MiAzMzAsIDI4MiAzNTIsIDI4NiAzNzIgQyAyNjYgMzY4LCAyNDYgMzUyLCAyMjggMzM0IFoiIGZpbGw9IiM2QTQ3RTgiLz48cGF0aCBkPSJNMjIyIDMyNCBDIDI0NiAzNDIsIDI1OCAzNjQsIDI1OCAzODQgQyAyNDAgMzc0LCAyMjYgMzU2LCAyMTQgMzM2IFoiIGZpbGw9IiMxNjg4QTMiLz48ZyBjbGFzcz0icC1ib2R5Ij48ZyBjbGFzcz0icC1jcmVzdCI+PGcgY2xhc3M9InAtY3Jlc3RJbiI+PHBhdGggZD0iTTE4NiAxMjQgQyAxNjggMTA0LCAxNTYgODQsIDE1NCA2NCBDIDE3MiA3MiwgMTkwIDk0LCAxOTggMTIwIFoiIGZpbGw9IiM2MjM2RDkiLz48cGF0aCBkPSJNMjE0IDEyMCBDIDIyNiA5OCwgMjQwIDg0LCAyNTQgNzYgQyAyNTAgOTYsIDIzNiAxMTQsIDIyMCAxMjYgWiIgZmlsbD0iIzYyMzZEOSIvPjxwYXRoIGQ9Ik0xOTAgMTI0IEMgMTgyIDkyLCAxOTAgNTgsIDIwNiAzOCBDIDIxNiA2NCwgMjE2IDk4LCAyMTAgMTI0IFoiIGZpbGw9InVybCgjcGljKSIvPjxwYXRoIGQ9Ik0yMDMgNTIgQyAxOTggNzIsIDE5OCA5MiwgMjAxIDExMCIgc3Ryb2tlPSIjQzlCM0ZGIiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iLjciLz48L2c+PC9nPjxwYXRoIGQ9Ik0yMDAgMTEwIEMgMjY0IDExMCwgMjk0IDE1MCwgMjk0IDIxMCBMIDI5MiAyNzIgQyAyOTAgMzIyLCAyNTQgMzQ4LCAyMDAgMzQ4IEMgMTQ2IDM0OCwgMTEwIDMyMiwgMTA4IDI3MiBMIDEwNiAyMTAgQyAxMDYgMTUwLCAxMzYgMTEwLCAyMDAgMTEwIFoiIGZpbGw9InVybCgjcGliKSIvPjxwYXRoIGQ9Ik0yMDAgMjM2IEMgMjQyIDIzNiwgMjY0IDI2OCwgMjYwIDMwMiBDIDI1NiAzMzIsIDIzMiAzNDQsIDIwMCAzNDQgQyAxNjggMzQ0LCAxNDQgMzMyLCAxNDAgMzAyIEMgMTM2IDI2OCwgMTU4IDIzNiwgMjAwIDIzNiBaIiBmaWxsPSJ1cmwoI3BpZykiLz48cGF0aCBkPSJNMTcyIDI3NiBxMTAgOCAyMCAwIE0yMDggMjc2IHExMCA4IDIwIDAgTTE4OCAzMDAgcTEyIDkgMjQgMCBNMTY0IDMwNCBxOCA3IDE2IDAgTTIyMCAzMDQgcTggNyAxNiAwIiBzdHJva2U9IiM1RkNGQzAiIHN0cm9rZS13aWR0aD0iMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBvcGFjaXR5PSIuNyIvPjxlbGxpcHNlIGN4PSIyMDAiIGN5PSIxOTAiIHJ4PSI4MiIgcnk9IjUwIiBmaWxsPSIjQzlGRkY0IiBvcGFjaXR5PSIuNTUiLz48cGF0aCBkPSJNMTQ2IDE0MCBDIDE2MCAxMjYsIDE3OCAxMjAsIDE5NCAxMjAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiIG9wYWNpdHk9Ii40NSIvPjxnIGNsYXNzPSJwLWV5ZU9wZW4iPjxlbGxpcHNlIGN4PSIxNjgiIGN5PSIxODYiIHJ4PSIyNSIgcnk9IjI4IiBmaWxsPSIjZmZmIi8+PGcgY2xhc3M9InAtcHVwaWwiPjxjaXJjbGUgY3g9IjE3MSIgY3k9IjE5MCIgcj0iMTMiIGZpbGw9IiMxQjFGM0IiLz48Y2lyY2xlIGN4PSIxNzYiIGN5PSIxODQiIHI9IjQuOCIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjE2NiIgY3k9IjE5NiIgcj0iMiIgZmlsbD0iI2ZmZiIvPjwvZz48ZyBjbGlwLXBhdGg9InVybCgjcGlMKSI+PHJlY3QgY2xhc3M9InAtbGlkIiB4PSIxNDAiIHk9IjEwMCIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU4IiBmaWxsPSIjMUZCM0E2Ii8+PC9nPjwvZz48ZyBjbGFzcz0icC1leWVPcGVuIj48ZWxsaXBzZSBjeD0iMjMyIiBjeT0iMTg2IiByeD0iMjUiIHJ5PSIyOCIgZmlsbD0iI2ZmZiIvPjxnIGNsYXNzPSJwLXB1cGlsIj48Y2lyY2xlIGN4PSIyMzUiIGN5PSIxOTAiIHI9IjEzIiBmaWxsPSIjMUIxRjNCIi8+PGNpcmNsZSBjeD0iMjQwIiBjeT0iMTg0IiByPSI0LjgiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIyMzAiIGN5PSIxOTYiIHI9IjIiIGZpbGw9IiNmZmYiLz48L2c+PGcgY2xpcC1wYXRoPSJ1cmwoI3BpUikiPjxyZWN0IGNsYXNzPSJwLWxpZCIgeD0iMjA0IiB5PSIxMDAiIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgZmlsbD0iIzFGQjNBNiIvPjwvZz48L2c+PGcgY2xhc3M9InAtZXllSGFwcHkiIHN0cm9rZT0iIzFCMUYzQiIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiPjxwYXRoIGQ9Ik0xNDggMTk2IFExNjggMTcwIDE4OCAxOTYiLz48cGF0aCBkPSJNMjEyIDE5NiBRMjMyIDE3MCAyNTIgMTk2Ii8+PC9nPjxnIGNsYXNzPSJwLWV5ZUNsb3NlZCIgc3Ryb2tlPSIjMUIxRjNCIiBzdHJva2Utd2lkdGg9IjYiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSI+PHBhdGggZD0iTTE0OCAxOTAgUTE2OCAyMDQgMTg4IDE5MCIvPjxwYXRoIGQ9Ik0yMTIgMTkwIFEyMzIgMjA0IDI1MiAxOTAiLz48L2c+PHBhdGggY2xhc3M9InAtYnJvdyBwLWJyb3dMIiBkPSJNMTQ2IDE1MiBRMTY2IDE0MSAxODYgMTQ5IiBzdHJva2U9IiM2MjM2RDkiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBmaWxsPSJub25lIi8+PHBhdGggY2xhc3M9InAtYnJvdyBwLWJyb3dSIiBkPSJNMjE0IDE0OSBRMjM0IDE0MSAyNTQgMTUyIiBzdHJva2U9IiM2MjM2RDkiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBmaWxsPSJub25lIi8+PGVsbGlwc2UgY2xhc3M9InAtY2hlZWsiIGN4PSIxMzgiIGN5PSIyMjQiIHJ4PSIxMyIgcnk9IjgiIGZpbGw9IiNGRjdBQTgiIG9wYWNpdHk9Ii40NSIvPjxlbGxpcHNlIGNsYXNzPSJwLWNoZWVrIiBjeD0iMjYyIiBjeT0iMjI0IiByeD0iMTMiIHJ5PSI4IiBmaWxsPSIjRkY3QUE4IiBvcGFjaXR5PSIuNDUiLz48ZWxsaXBzZSBjbGFzcz0icC1tb3V0aCIgY3g9IjIwMCIgY3k9IjIzNCIgcng9IjEzIiByeT0iOSIgZmlsbD0iIzdBMjM0MCIvPjxwYXRoIGNsYXNzPSJwLWphdyIgZD0iTTE4NSAyMjYgQyAxOTAgMjQ4LCAyMTAgMjQ4LCAyMTUgMjI2IEMgMjA4IDIzMiwgMTkyIDIzMiwgMTg1IDIyNiBaIiBmaWxsPSIjRTA3MzBBIi8+PHBhdGggZD0iTTE4MSAyMDcgQyAxODggMTk3LCAyMTIgMTk3LCAyMTkgMjA3IEMgMjI3IDIyMCwgMjIwIDI0MCwgMjA0IDI1MCBDIDE5OSAyNTMsIDE5NSAyNDksIDE5NyAyNDMgQyAxOTIgMjMyLCAxODMgMjIxLCAxODEgMjA3IFoiIGZpbGw9InVybCgjcGlrKSIvPjxwYXRoIGQ9Ik0xOTAgMjA2IEMgMTk2IDIwMiwgMjA2IDIwMiwgMjEwIDIwNiIgc3Ryb2tlPSIjRkZFMkE4IiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIvPjxnIGNsYXNzPSJwLWdsYXNzZXMiPjxyZWN0IHg9IjEyOCIgeT0iMTY4IiB3aWR0aD0iMTQ0IiBoZWlnaHQ9IjEwIiBmaWxsPSIjMTExIi8+PHBhdGggZD0iTTEzOCAxNzggaDU2IHYxOCBoLTggdjggaC00MCB2LTggaC04IFoiIGZpbGw9IiMxMTEiLz48cGF0aCBkPSJNMjA2IDE3OCBoNTYgdjE4IGgtOCB2OCBoLTQwIHYtOCBoLTggWiIgZmlsbD0iIzExMSIvPjxnIGZpbGw9IiNmZmYiPjxyZWN0IHg9IjE0OCIgeT0iMTgyIiB3aWR0aD0iOCIgaGVpZ2h0PSI4Ii8+PHJlY3QgeD0iMTU2IiB5PSIxOTAiIHdpZHRoPSI4IiBoZWlnaHQ9IjgiLz48cmVjdCB4PSIyMTYiIHk9IjE4MiIgd2lkdGg9IjgiIGhlaWdodD0iOCIvPjxyZWN0IHg9IjIyNCIgeT0iMTkwIiB3aWR0aD0iOCIgaGVpZ2h0PSI4Ii8+PC9nPjwvZz48L2c+PGcgY2xhc3M9InAtd2luZ0wiPjxwYXRoIGQ9Ik0xMjIgMjEwIEMgOTAgMjE0LCA3NiAyNTIsIDgyIDI4OCBDIDg2IDMwNiwgMTA2IDMwNiwgMTE0IDI5MiBDIDEyMiAyNzIsIDEyOCAyNDAsIDEyMiAyMTAgWiIgZmlsbD0idXJsKCNwaXcpIi8+PHBhdGggZD0iTTEwMCAyNTAgcTggMTAgMTggOCBNOTQgMjcyIHE4IDkgMTggNiIgc3Ryb2tlPSIjMEY3QTg2IiBzdHJva2Utd2lkdGg9IjMiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iLjYiLz48L2c+PGcgY2xhc3M9InAtd2luZ1IiPjxwYXRoIGQ9Ik0yNzggMjEwIEMgMzEwIDIxNCwgMzI0IDI1MiwgMzE4IDI4OCBDIDMxNCAzMDYsIDI5NCAzMDYsIDI4NiAyOTIgQyAyNzggMjcyLCAyNzIgMjQwLCAyNzggMjEwIFoiIGZpbGw9InVybCgjcGl3KSIvPjxwYXRoIGQ9Ik0zMDAgMjUwIHEtOCAxMCAtMTggOCBNMzA2IDI3MiBxLTggOSAtMTggNiIgc3Ryb2tlPSIjMEY3QTg2IiBzdHJva2Utd2lkdGg9IjMiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iLjYiLz48L2c+PC9nPjwvZz48ZyBjbGFzcz0icC1meCBwLXNwYXJrbGVzIiBmaWxsPSIjRkZDOTNDIj48cGF0aCBkPSJNNzAgMTIwIGw2IDE0IDE0IDYgLTE0IDYgLTYgMTQgLTYgLTE0IC0xNCAtNiAxNCAtNiBaIi8+PHBhdGggc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouMjVzIiBkPSJNMzMwIDEwMCBsNSAxMiAxMiA1IC0xMiA1IC01IDEyIC01IC0xMiAtMTIgLTUgMTIgLTUgWiIvPjxwYXRoIHN0eWxlPSJhbmltYXRpb24tZGVsYXk6LjVzIiBmaWxsPSIjQTQ3Q0ZGIiBkPSJNMzQ2IDI1MCBsNCA5IDkgNCAtOSA0IC00IDkgLTQgLTkgLTkgLTQgOSAtNCBaIi8+PHBhdGggc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouNHMiIGZpbGw9IiNBNDdDRkYiIGQ9Ik01NCAyNjAgbDQgOSA5IDQgLTkgNCAtNCA5IC00IC05IC05IC00IDkgLTQgWiIvPjwvZz48ZyBjbGFzcz0icC1meCBwLWV4Y2xhaW0iPjx0ZXh0IHg9IjMwMCIgeT0iMTEwIiBmb250LWZhbWlseT0iTnVuaXRvLHN5c3RlbS11aSxzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU4IiBmaWxsPSIjRkY2QjRBIj4hPC90ZXh0PjwvZz48cGF0aCBjbGFzcz0icC1meCBwLXRlYXIiIGQ9Ik0xNTAgMjE0IEMgMTUwIDIxNCwgMTQwIDIyOCwgMTQwIDIzNCBhMTAgMTAgMCAwIDAgMjAgMCBDIDE2MCAyMjgsIDE1MCAyMTQsIDE1MCAyMTQgWiIgZmlsbD0iIzdGRDNGRiIvPjxwYXRoIGNsYXNzPSJwLWZ4IHAtaGVhcnQiIGQ9Ik0zMzAgMTcwIGMtOCAtMTIgLTI2IC02IC0yNCA4IGMyIDEwIDE0IDE4IDI0IDI2IGMxMCAtOCAyMiAtMTYgMjQgLTI2IGMyIC0xNCAtMTYgLTIwIC0yNCAtOCBaIiBmaWxsPSIjRkY1QzhBIi8+PGcgY2xhc3M9InAtZnggcC1xdWVzdGlvbiIgZm9udC1mYW1pbHk9Ik51bml0byxzeXN0ZW0tdWksc2Fucy1zZXJpZiIgZm9udC13ZWlnaHQ9IjkwMCIgZmlsbD0iIzdDNERGRiI+PHRleHQgeD0iMjkyIiB5PSIxMTAiIGZvbnQtc2l6ZT0iNDYiPj88L3RleHQ+PHRleHQgeD0iMzIyIiB5PSI3OCIgZm9udC1zaXplPSIzMCI+PzwvdGV4dD48L2c+PGcgY2xhc3M9InAtZnggcC16enoiIGZvbnQtZmFtaWx5PSJOdW5pdG8sc3lzdGVtLXVpLHNhbnMtc2VyaWYiIGZvbnQtd2VpZ2h0PSI5MDAiIGZpbGw9IiM1QTMxQ0MiPjx0ZXh0IHg9IjI3MCIgeT0iMTIwIiBmb250LXNpemU9IjMwIj5aPC90ZXh0Pjx0ZXh0IHg9IjI3MCIgeT0iMTIwIiBmb250LXNpemU9IjI0Ij56PC90ZXh0Pjx0ZXh0IHg9IjI3MCIgeT0iMTIwIiBmb250LXNpemU9IjIwIj56PC90ZXh0PjwvZz48ZyBjbGFzcz0icC1meCBwLWNvbmZldHRpIj48cmVjdCB4PSI4MCIgeT0iNDAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNiIgcng9IjIiIGZpbGw9IiNGRkM5M0MiLz48cmVjdCB4PSIxNDAiIHk9IjIwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIyIiBmaWxsPSIjN0M0REZGIiBzdHlsZT0iYW5pbWF0aW9uLWRlbGF5Oi4zcyIvPjxyZWN0IHg9IjI1MCIgeT0iMzAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNiIgcng9IjIiIGZpbGw9IiNGRjVDOEEiIHN0eWxlPSJhbmltYXRpb24tZGVsYXk6LjZzIi8+PHJlY3QgeD0iMzIwIiB5PSI1MCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE2IiByeD0iMiIgZmlsbD0iIzJFQzRCNiIgc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouMTVzIi8+PHJlY3QgeD0iMjAwIiB5PSIxMCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE2IiByeD0iMiIgZmlsbD0iI0ZGOUYxQyIgc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouOXMiLz48cmVjdCB4PSI0MCIgeT0iOTAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNiIgcng9IjIiIGZpbGw9IiMyRUM0QjYiIHN0eWxlPSJhbmltYXRpb24tZGVsYXk6MS4xcyIvPjxyZWN0IHg9IjM1MCIgeT0iMTEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIyIiBmaWxsPSIjRkZDOTNDIiBzdHlsZT0iYW5pbWF0aW9uLWRlbGF5Oi40NXMiLz48L2c+PHN0eWxlPi5waS1zdmcgKnt0cmFuc2Zvcm0tYm94OmZpbGwtYm94fQoucGktc3ZnIC5wLXJvb3QsLnBpLXN2ZyAucC1ib2R5LC5waS1zdmcgLnAtY3Jlc3QsLnBpLXN2ZyAucC1jcmVzdElue3RyYW5zZm9ybS1vcmlnaW46NTAlIDEwMCV9Ci5waS1zdmcgLnAtd2luZ0x7dHJhbnNmb3JtLW9yaWdpbjoxMDAlIDAlfS5waS1zdmcgLnAtd2luZ1J7dHJhbnNmb3JtLW9yaWdpbjowJSAwJX0KLnBpLXN2ZyAucC1zaGFkb3csLnBpLXN2ZyAucC1wdXBpbHt0cmFuc2Zvcm0tb3JpZ2luOjUwJSA1MCV9Ci5waS1zdmcgLnAtbW91dGh7dHJhbnNmb3JtLW9yaWdpbjo1MCUgMCU7dHJhbnNmb3JtOnNjYWxlWSgwKX0KLnBpLXN2ZyAucC1leWVDbG9zZWQsLnBpLXN2ZyAucC1nbGFzc2VzLC5waS1zdmcgLnAtZnh7b3BhY2l0eTowfQoucGktc3ZnIC5wLWV5ZUhhcHB5e29wYWNpdHk6MH0KLnBpLXN2ZyAqe2FuaW1hdGlvbi1maWxsLW1vZGU6Ym90aDthbmltYXRpb24tdGltaW5nLWZ1bmN0aW9uOmVhc2UtaW4tb3V0fQoucGktc3ZnIC5wLXJvb3R7YW5pbWF0aW9uOnBpUG9wIDMuNHMgYm90aH0KLnBpLXN2ZyAucC1zaGFkb3d7YW5pbWF0aW9uOnBpU2hhZG93IDMuNHMgYm90aH0KLnBpLXN2ZyAucC1jcmVzdElue2FuaW1hdGlvbjpwaUNyZXN0IDMuNHMgYm90aH0KLnBpLXN2ZyAucC1jcmVzdHthbmltYXRpb246cGlTd2F5IDNzIGVhc2UtaW4tb3V0IDMuNHMgaW5maW5pdGV9Ci5waS1zdmcgLnAtYm9keXthbmltYXRpb246cGlCcmVhdGhlIDMuMnMgZWFzZS1pbi1vdXQgMy40cyBpbmZpbml0ZX0KLnBpLXN2ZyAucC1wdXBpbHthbmltYXRpb246cGlMb29rIDMuNHMgYm90aH0KLnBpLXN2ZyAucC1leWVPcGVue2FuaW1hdGlvbjpwaUV5ZU9wZW4gMy40cyBib3RofQoucGktc3ZnIC5wLWV5ZUhhcHB5e2FuaW1hdGlvbjpwaUV5ZUhhcHB5IDMuNHMgYm90aH0KLnBpLXN2ZyAucC1saWR7YW5pbWF0aW9uOnBpQmxpbmsgMy40cyBib3RofQoucGktc3ZnIC5wLXdpbmdMe2FuaW1hdGlvbjpwaVdpbmdMIDMuNHMgYm90aH0KLnBpLXN2ZyAucC13aW5nUnthbmltYXRpb246cGlXaW5nUiAzLjRzIGJvdGh9Ci5waS1zdmcgLnAtamF3e2FuaW1hdGlvbjpwaUphdyAzLjRzIGJvdGh9Ci5waS1zdmcgLnAtbW91dGh7YW5pbWF0aW9uOnBpTW91dGggMy40cyBib3RofQoucGktc3ZnIC5wLWNoZWVre2FuaW1hdGlvbjpwaUNoZWVrIDMuNHMgYm90aH0KLnBpLXN2ZyAucC1zcGFya2xlc3thbmltYXRpb246cGlTcGFyayAzLjRzIGJvdGh9Ci5waS1zdmcgLnAtc3BhcmtsZXMgcGF0aHthbmltYXRpb246cGlTcGFya1BvcCAuOHMgZWFzZS1vdXQgMi4ycyAzIGJvdGh9CkBrZXlmcmFtZXMgcGlQb3B7MCV7dHJhbnNmb3JtOnNjYWxlKDApIHJvdGF0ZSgtMjVkZWcpfTE0JXt0cmFuc2Zvcm06c2NhbGUoMS4xNCwxLjA4KSByb3RhdGUoNmRlZyl9MjAle3RyYW5zZm9ybTpzY2FsZSguOTYpIHJvdGF0ZSgtMmRlZyl9MjUle3RyYW5zZm9ybTpzY2FsZSgxKSByb3RhdGUoMCl9NjQle3RyYW5zZm9ybTp0cmFuc2xhdGVZKDApfTcwJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgtMzRweCkgc2NhbGUoLjk2LDEuMDUpfTc2JXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgwKSBzY2FsZSgxLjA2LC45NCl9ODEle3RyYW5zZm9ybTp0cmFuc2xhdGVZKC0xNHB4KX04NiUsMTAwJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgwKSBzY2FsZSgxKX19CkBrZXlmcmFtZXMgcGlTaGFkb3d7MCV7dHJhbnNmb3JtOnNjYWxlKDApO29wYWNpdHk6MH0xNCUsNjQle3RyYW5zZm9ybTpzY2FsZSgxKTtvcGFjaXR5Oi4yNX03MCV7dHJhbnNmb3JtOnNjYWxlKC43KX03NiV7dHJhbnNmb3JtOnNjYWxlKDEuMDUpfTgxJXt0cmFuc2Zvcm06c2NhbGUoLjg1KX04NiUsMTAwJXt0cmFuc2Zvcm06c2NhbGUoMSk7b3BhY2l0eTouMjV9fQpAa2V5ZnJhbWVzIHBpQ3Jlc3R7MCUsMTQle3RyYW5zZm9ybTpzY2FsZSgxLC42KX0yMSV7dHJhbnNmb3JtOnNjYWxlKDEsMS4zNSl9Mjcle3RyYW5zZm9ybTpzY2FsZSgxLC45KX0zMiUsNjQle3RyYW5zZm9ybTpzY2FsZSgxLDEpfTcwJXt0cmFuc2Zvcm06c2NhbGUoMS4xMiwxLjMpfTg2JSwxMDAle3RyYW5zZm9ybTpzY2FsZSgxLjA1LDEuMSl9fQpAa2V5ZnJhbWVzIHBpU3dheXswJSwxMDAle3RyYW5zZm9ybTpyb3RhdGUoLTNkZWcpfTUwJXt0cmFuc2Zvcm06cm90YXRlKDNkZWcpfX0KQGtleWZyYW1lcyBwaUJyZWF0aGV7MCUsMTAwJXt0cmFuc2Zvcm06c2NhbGUoMSl9NTAle3RyYW5zZm9ybTpzY2FsZSgxLjAxNSwxLjAzKX19CkBrZXlmcmFtZXMgcGlMb29rezAlLDM0JXt0cmFuc2Zvcm06dHJhbnNsYXRlKDAsMCl9MzglLDQ1JXt0cmFuc2Zvcm06dHJhbnNsYXRlKC03cHgsMnB4KX00OSUsNTYle3RyYW5zZm9ybTp0cmFuc2xhdGUoN3B4LDJweCl9NjAlLDEwMCV7dHJhbnNmb3JtOnRyYW5zbGF0ZSgwLDApfX0KQGtleWZyYW1lcyBwaUV5ZU9wZW57MCUsNjQle29wYWNpdHk6MX02NiUsMTAwJXtvcGFjaXR5OjB9fQpAa2V5ZnJhbWVzIHBpRXllSGFwcHl7MCUsNjQle29wYWNpdHk6MH02NiUsMTAwJXtvcGFjaXR5OjF9fQpAa2V5ZnJhbWVzIHBpQmxpbmt7MCUsMjkle3RyYW5zZm9ybTp0cmFuc2xhdGVZKDApfTMxJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSg1OHB4KX0zMyUsMTAwJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgwKX19CkBrZXlmcmFtZXMgcGlXaW5nTHswJSw2NCV7dHJhbnNmb3JtOnJvdGF0ZSgwKX03MCV7dHJhbnNmb3JtOnJvdGF0ZSg1NWRlZyl9NzYle3RyYW5zZm9ybTpyb3RhdGUoMTVkZWcpfTgxJXt0cmFuc2Zvcm06cm90YXRlKDQ1ZGVnKX04OCUsMTAwJXt0cmFuc2Zvcm06cm90YXRlKDIwZGVnKX19CkBrZXlmcmFtZXMgcGlXaW5nUnswJSw2NCV7dHJhbnNmb3JtOnJvdGF0ZSgwKX03MCV7dHJhbnNmb3JtOnJvdGF0ZSgtNTVkZWcpfTc2JXt0cmFuc2Zvcm06cm90YXRlKC0xNWRlZyl9ODEle3RyYW5zZm9ybTpyb3RhdGUoLTQ1ZGVnKX04OCUsMTAwJXt0cmFuc2Zvcm06cm90YXRlKC0yMGRlZyl9fQpAa2V5ZnJhbWVzIHBpSmF3ezAlLDkle3RyYW5zZm9ybTp0cmFuc2xhdGVZKDApfTExJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSg4cHgpfTE0JXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgycHgpfTE3JXt0cmFuc2Zvcm06dHJhbnNsYXRlWSg5cHgpfTIyJSw2NCV7dHJhbnNmb3JtOnRyYW5zbGF0ZVkoMCl9NzAlLDEwMCV7dHJhbnNmb3JtOnRyYW5zbGF0ZVkoOHB4KX19CkBrZXlmcmFtZXMgcGlNb3V0aHswJSw5JXt0cmFuc2Zvcm06c2NhbGVZKDApfTExJXt0cmFuc2Zvcm06c2NhbGVZKDEpfTE0JXt0cmFuc2Zvcm06c2NhbGVZKC4yKX0xNyV7dHJhbnNmb3JtOnNjYWxlWSgxLjIpfTIyJSw2NCV7dHJhbnNmb3JtOnNjYWxlWSgwKX03MCUsMTAwJXt0cmFuc2Zvcm06c2NhbGVZKDEuMSl9fQpAa2V5ZnJhbWVzIHBpQ2hlZWt7MCUsNjQle29wYWNpdHk6LjQ1fTcwJSwxMDAle29wYWNpdHk6Ljh9fQpAa2V5ZnJhbWVzIHBpU3Bhcmt7MCUsNjUle29wYWNpdHk6MH02OCUsMTAwJXtvcGFjaXR5OjF9fQpAa2V5ZnJhbWVzIHBpU3BhcmtQb3B7MCV7dHJhbnNmb3JtOnNjYWxlKDApIHJvdGF0ZSgwKX01MCV7dHJhbnNmb3JtOnNjYWxlKDEuMikgcm90YXRlKDQ1ZGVnKX0xMDAle3RyYW5zZm9ybTpzY2FsZSgwKSByb3RhdGUoOTBkZWcpfX0gQG1lZGlhKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246cmVkdWNlKXsucGktc3ZnICp7YW5pbWF0aW9uOm5vbmUhaW1wb3J0YW50fX08L3N0eWxlPjwvc3ZnPg==';
  const teamMascot = (cls='') => '<img class="t64-papi '+cls+'" src="'+approvedPapi+'" alt="Papi">';
  const teamIcon = name => '<i class="t64-icon '+(name==='people'?'t64-icon-people':'t64-'+name)+'" aria-hidden="true"></i>';
  const token = () => localStorage.getItem('ing_token') || '';
  const number = value => (Number(value) || 0).toLocaleString('tr-TR');
  const image = emblem => '<img class="dm-team-crest" alt="" src="friends-assets/team-crests/' +
    Math.min(20, Math.max(1, Number(emblem) || 1)) + '.webp?v=2">';
  const button = (action, label, data = '') => '<button type="button" data-team-action="' + action + '"' +
    (data ? ' data-team-id="' + escaped(data) + '"' : '') + '>' + label + '</button>';
  const peopleIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="8" r="2.5"/><path d="M1 20v-2a7 7 0 0 1 14 0v2zm16 0v-2a9 9 0 0 0-1.8-5.4A5.5 5.5 0 0 1 23 18v2z"/></svg>';
  const portrait = (name, size, papi) => window.dmPapiProfile?.markup(papi, size) || window.karakterSvg?.(name, size) || (window.dmStarterAvatar?.(name,size)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
  let owner = '';
  let rankingOwner = '', rankingMode = 'cycle';
  const freshRankState = () => ({ rows: null, error: null, time: 0, request: null });
  let rankingStates = { cycle: freshRankState(), all: freshRankState() };
  let snapshot = null;
  let awards = [];
  let bonus = 0;
  let error = null;
  let loadedAt = 0;
  let loading = false;
  let refreshAfterLoad = false;
  let working = false;
  let dialog = null;
  const announcedRequests = new Set();
  let searchVersion = 0;
  const premiumTickets = new Map();
  const norm = value => String(value || '').trim().toLocaleLowerCase('tr');
  document.addEventListener('dm:logout', teamSwrPurge);

  const teamSwrPrefix = 'dm.swr.team.v1:';
  const teamSwrTtlMs = 600000;
  function teamSwrKey(tok) {
    const s = String(tok || '');
    return s ? teamSwrPrefix + encodeURIComponent(s.slice(-16)) : '';
  }
  function teamSwrRead(tok) {
    try {
      const k = teamSwrKey(tok);
      if (!k || typeof localStorage?.getItem !== 'function') return null;
      const d = JSON.parse(localStorage.getItem(k) || 'null');
      if (!d || d.v !== 1 || !d.snapshot || Date.now() - Number(d.at || 0) > teamSwrTtlMs) return null;
      return d;
    } catch { return null; }
  }
  function teamSwrWrite(tok, st, aw, bn) {
    try {
      const k = teamSwrKey(tok);
      if (!k || !st || typeof localStorage?.setItem !== 'function') return;
      localStorage.setItem(k, JSON.stringify({ v: 1, at: Date.now(), snapshot: st, awards: aw || [], bonus: Number(bn) || 0 }));
    } catch {}
  }
  function teamSwrPurge() {
    try {
      if (typeof localStorage?.removeItem !== 'function') return;
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(teamSwrPrefix)) localStorage.removeItem(k);
      }
    } catch {}
  }

  async function rpc(method, args = {}) {
    const identity = token();
    if (!identity) throw Error('Takımım için öğrenci hesabınla giriş yap.');
    const client = window.supabaseClient;
    let result;
    if (client?.rpc) {
      const {data, error:failure} = await client.rpc(method, {p_token:identity, ...args});
      if (failure) throw Error('Takım servisine ulaşılamadı. Tekrar dene.');
      result = data;
    } else {
      const res = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + method, {
        method:'POST', headers:{apikey:SUPABASE_ANON_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({p_token:identity, ...args}), signal:AbortSignal.timeout(12000)
      });
      if (!res.ok) throw Error('Takım servisine ulaşılamadı. Tekrar dene.');
      result = await res.json();
    }
    if (identity !== token()) throw Error('Öğrenci oturumu değişti.');
    if (!result?.ok) {
      const session = window.dmLiveDuel?.raceBridge;
      const issue = session?.isSessionError?.(result)
        ? await session.studentSessionIssue?.(identity,result.message)
        : null;
      const failure = new Error(issue?.message || result?.message || 'Takım işlemi tamamlanamadı.');
      if (issue?.field) failure.profileField = issue.field;
      throw failure;
    }
    return result;
  }

  const manage = (action, data = {}) => rpc('dm_team_manage', {p_action:action,p_data:data});
  const giftHelp = '<p class="dm-team-gift-help"><span aria-hidden="true">⚡</span><span><strong>Takımına enerji hediye et</strong><small>Takım arkadaşının avatarına dokun. Her takım arkadaşına günde bir kez 3 enerji yollayabilirsin. Takımın haftalık 200 puana ulaşınca hediye 5 enerji olur.</small></span></p>';

  function memberAvatar(member, size) {
    return '<button type="button" class="dm-team-roster-avatar" data-team-action="member-card" data-team-id="' +
      escaped(member.id) + '" aria-haspopup="dialog" aria-label="' + escaped(member.name) + ' bilgi kartı" ' +
      (window.dmMemberAvatar?.attrs(member.name) || '') + '>' + portrait(member.name,size,member.papi) + '</button>';
  }

  const refreshHome = () => { window.dmFriends?.redrawArena?.(); paintRanking(); };

  async function load(force = false) {
    const current = token();
    if (current !== owner) {
      owner = current; snapshot = null; awards = []; bonus = 0; loadedAt = 0; error = null; loading = false;
      refreshAfterLoad = false; dialog?.close(); premiumTickets.clear(); announcedRequests.clear();
      const cached = teamSwrRead(current);
      if (cached) {
        snapshot = cached.snapshot; awards = cached.awards; bonus = cached.bonus;
        refreshHome();
      }
    }
    if (loading) {
      refreshAfterLoad ||= force;
      return;
    }
    if (!current || working || (!force && Date.now()-loadedAt<30000)) return;
    loading = true;
    try {
      const state = await manage('state');
      if (current !== token()) return;
      snapshot = state; error = null;
      // Score totals must not be lost when the independent reward endpoint is slow or unavailable.
      refreshHome();
      try { const rewards=await rpc('dm_team_rewards'); if(current!==token())return; if(rewards?.ok!==false){awards=rewards.awards||[];bonus=rewards.bonusEnergy??bonus;} } catch {}
      teamSwrWrite(current, snapshot, awards, bonus);
    } catch (failure) {
      if (current === token()) error = failure;
    } finally {
      if (current === token()) {
        loadedAt = Date.now(); loading = false; refreshHome(); maybeOpenRequest();
        if (refreshAfterLoad) {
          refreshAfterLoad = false;
          void load(true);
        }
      }
    }
  }

  function tasks() {
    const items = [['Premium Turu',snapshot.tasks?.premium,3,'games','premium'],['Düello Günü',snapshot.tasks?.duel,3,'swords','duel'],['Birlikte Oyna',snapshot.tasks?.people,2,'people','members']];
    const count=(done,goal)=>Math.min(Math.max(0,Number(done)||0),goal);
    return '<section class="t64-section"><header><h3>Günlük görevler</h3><span class="t64-count">'+items.filter(([,done,goal])=>count(done,goal)>=goal).length+'/3</span></header>'+
      items.map(([label,done,goal,icon,action])=>'<button type="button" class="t64-task" data-team-action="'+action+'"><span class="t64-task-icon">'+teamIcon(icon)+'</span><span class="t64-grow"><b>'+label+'</b><span class="t64-meter"><i style="width:'+count(done,goal)/goal*100+'%"></i></span></span><b class="t64-task-count">'+count(done,goal)+'/'+goal+(count(done,goal)>=goal?' ✓':'')+'</b></button>').join('')+'</section>';
  }

  function pendingRequests(kind) {
    return (snapshot?.requests || []).filter(item =>
      (!kind || item.kind===kind) && (!item.expiresAt || Date.parse(item.expiresAt)>Date.now()));
  }

  function requestRows(items) {
    return items.map(item => {
      const displayName=item.kind==='join'?item.person:item.name;
      const message=item.kind==='invite'?'Seni takımına davet ediyor!':
        item.kind==='transfer'?'Kaptanlığı sana devretmek istiyor.':'Takımına katılmak istiyor!';
      const crest=item.crest ?? snapshot?.team?.crest;
      const emblem=crest?image(crest):'<span class="dm-team-request-fallback" aria-hidden="true">★</span>';
      return '<article class="dm-team-request-card">'+
        '<div class="dm-team-request-art"><span aria-hidden="true" class="dm-team-request-star star-left">✦</span>'+
        emblem+'<span aria-hidden="true" class="dm-team-request-star star-right">✧</span></div>'+
        '<h3>'+escaped(displayName)+'</h3><p>'+escaped(message)+'</p>'+
        (item.expiresAt?'<small class="dm-team-request-time" data-team-expires="'+escaped(item.expiresAt)+'"></small>':'')+
        '<div class="dm-team-buttons">'+
        button('accept','✓ Kabul Et',item.id)+button('reject','Reddet',item.id)+'</div></article>';
    }).join('');
  }

  function requestSection(kind, title) {
    const count=pendingRequests(kind).length;
    return '<section class="dm-team-card"><div class="dm-team-buttons">'+
      button('requests',title+(count?' <strong style="color:#b91f39">('+count+')</strong>':''),kind)+'</div></section>';
  }

  function openRequests(kind, onlyId) {
    const rows=pendingRequests(kind).filter(item=>!onlyId || item.id===onlyId);
    const title=kind==='invite'?'Davetler':kind==='join'?'Başvurular':'Takım İstekleri';
    sheet(title,requestRows(rows)||'<p>Bekleyen istek bulunmuyor.</p>');
    dialog.dataset.requestKind=kind || '';
    dialog.classList.add('dm-team-request-sheet');
    for (const item of rows) announcedRequests.add(item.id);
    paintExpiry();
  }

  function maybeOpenRequest() {
    if (dialog || working || document.hidden || document.querySelector('dialog[open],.dm-center-detail-layer,.dm-center-layer,.kb-perde')) return;
    const item=pendingRequests().find(item=>['join','invite'].includes(item.kind)&&!announcedRequests.has(item.id));
    if (item) openRequests(item.kind,item.id);
  }

  function paintExpiry() {
    if (!dialog) return;
    for (const label of dialog.querySelectorAll('[data-team-expires]')) {
      const remaining=Math.max(0,Math.ceil((Date.parse(label.dataset.teamExpires)-Date.now())/60000));
      label.textContent=remaining?'Kalan süre: '+Math.floor(remaining/60)+' sa '+remaining%60+' dk':'İsteğin süresi doldu.';
      if (!remaining) for (const control of label.parentElement.querySelectorAll('button')) control.disabled=true;
    }
  }

  async function navigateRequests(kind) {
    window.dmFriends?.showArena?.('team');
    if (loading) {
      for (let i=0;i<40&&loading;i++) await new Promise(resolve=>setTimeout(resolve,300));
    } else await load(true);
    if (owner===token() && token()) openRequests(kind);
  }

  function rewardRows() {
    return awards.map((award,index)=>'<div class="dm-team-info"><strong>'+escaped(award.name)+' · '+escaped(award.week)+'</strong><p>'+
      (award.claimed?'':number(award.gold)+' altın · '+number(award.xp)+' XP · ')+
      number(award.energy)+' enerji</p>'+button('claim',award.claimed?'Enerjiyi Al':'Sandığını Aç',String(index))+'</div>').join('');
  }

  const profileButton = () => button('complete-profile','Bilgilerimi Tamamla <span aria-hidden="true">›</span>');
  function showProfileIssue(failure, identity) {
    if (!failure.profileField || identity !== token()) return false;
    dialog?.close();
    return window.dmProfileNotice.show(failure.profileField,identity);
  }

  function noticeHtml(failure, action, context, title) {
    return window.dmProfileNotice.card({field:failure.profileField, context, title,
      detail:failure.message || 'Biraz sonra tekrar dene.'},
    (failure.profileField ? profileButton() : '') + button(action,'Tekrar Dene'));
  }

  function t64Link(action, icon, title, sub='', id='') {
    return '<button type="button" class="t64-link" data-team-action="'+action+'"'+(id?' data-team-id="'+escaped(id)+'"':'')+'>'+teamIcon(icon)+'<span class="t64-grow"><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><span aria-hidden="true">›</span></button>';
  }
  function teamInviteState() {
    const team=snapshot?.team, members=Array.isArray(snapshot?.members)?snapshot.members:[];
    const captain=!!team&&team.captain===snapshot.me;
    const capacity=snapshot?.capacity===null?null:Number(snapshot?.capacity)||3;
    return {captain,full:capacity!==null&&members.length>=capacity};
  }
  function teamInviteButton() {
    const {captain,full}=teamInviteState();
    if(!captain)return '';
    return '<button type="button" class="t64-invite-cta" data-team-action="invite"'+(full?' disabled aria-label="Üye Davet Et — Takım dolu"':'')+'>'+teamIcon('people')+'<span>Üye Davet Et'+(full?'<small>Takım dolu</small>':'')+'</span></button>';
  }
  function html() {
    if (owner === token() && error && (error.profileField || !snapshot)) return noticeHtml(error,'refresh','Takımım’ı','Takımım şu anda açılamadı');
    if (owner!==token() || !snapshot) return '<section class="dm-team-card" role="status">Takım yükleniyor…</section>';
    const team=snapshot.team, rank=t64Link('ranking-open','trophy','Takım sıralaması','15 günlük · Tüm zamanlar'), reward=rewardRows();
    if (!team) {
      const invites=pendingRequests('invite');
      return '<div class="dm-t64"><section class="t64-camp t64-welcome"><div class="t64-copy"><h2>Birlikte daha güçlüyüz!</h2><p>Takımını kur, arkadaşlarınla oyna ve ortak ödülleri aç.</p></div>'+teamMascot()+'<div class="t64-badges">'+[4,5,7].map(image).join('')+'</div></section>'+
       '<div class="t64-actions">'+button('search',teamIcon('people')+'Takıma katıl')+button('create',teamIcon('flag')+'Takım oluştur')+'</div>'+
       '<section class="t64-section"><header><h3>Takım davetleri</h3><span class="t64-count">'+invites.length+'</span></header>'+
       (invites.map(item=>'<button type="button" data-team-action="request-card" data-team-id="'+escaped(item.id)+'" class="t64-link">'+image(item.crest)+'<span class="t64-grow"><b>'+escaped(item.name)+'</b><small>Seni takımına davet ediyor</small></span><span class="t64-pill">İncele ›</span></button>').join('')||'<p class="t64-empty">Bekleyen davetin yok.</p>')+'</section>'+
       (pendingRequests('transfer').length?t64Link('requests','people','Kaptanlık teklifleri','Bekleyen istekler','transfer'):'')+(awards.length?t64Link('reward-open','trophy','Takım sandığın','Ödüllerin hazır'):'')+rank+'</div>';
    }
    const members=Array.isArray(snapshot.members)?snapshot.members:[], capacity=snapshot.capacity === null ? null : Number(snapshot.capacity) || 3;
    const captain=team.captain===snapshot.me, points=Math.max(0,Number(snapshot.points)||0), pct=Math.min(100,points/150*100);
    const pending=(captain?pendingRequests('join').length:0)+pendingRequests('transfer').length;
    const portraits=members.slice(0,3).map((m,i)=>'<div class="t64-person">'+memberAvatar(m,40)+'<small>'+escaped(m.id===snapshot.me?'Sen':m.name)+'</small>'+(m.id===team.captain?'<em>Kaptan</em>':'')+'</div>').join('');
    return '<div class="dm-t64"><section class="t64-camp t64-club"><div class="t64-team">'+image(team.crest)+'<div class="t64-grow"><h2>'+escaped(team.name)+'</h2><p>'+members.length+(capacity===null?' üye · Sınırsız':'/'+capacity+' üye')+' · '+(captain?'Kaptan':'Üye')+'</p></div>'+button('settings','<span aria-hidden="true">⚙</span>')+'</div><div class="t64-people">'+portraits+'<div class="t64-roster-actions">'+button('members','Tüm Üyeler ›')+teamInviteButton()+'</div>'+'</div></section>'+
      '<button class="t64-reward" type="button" data-team-action="reward-open"><span class="t64-grow"><span class="t64-score"><b>Takım sandığı</b><strong>'+number(points)+'/150</strong></span><span class="t64-meter"><i style="width:'+pct+'%"></i></span><small>'+(awards.length?'Sandığın hazır! Açmak için dokun.':points>=150?'Hedef tamamlandı. Ödüllerini incele.':number(150-points)+' puan kaldı')+'</small></span><img src="journey26/chest.webp" alt="Takım sandığı"></button>'+
      '<div class="t64-actions">'+button('premium',teamIcon('games')+'Takım için oyna')+button('duel',teamIcon('swords')+'Düello başlat')+'</div>'+
      tasks()+t64Link('activity-open','spark','Takım hareketleri',pending?pending+' bekleyen başvuru':'Son takım etkinlikleri')+rank+'</div>';
  }

  function teamSheetHero(team, subtitle) {
    return '<section class="t64-team-sheet-hero">'+image(team.crest)+'<div><h3>'+escaped(team.name)+'</h3><p>'+escaped(subtitle)+'</p></div></section>';
  }
  function openTeamActivity(){
    const team=snapshot?.team;
    if(!team)return;
    const latest=snapshot.latest, captain=team.captain===snapshot.me;
    const requests=(captain?requestSection('join','Başvurular'):'')+requestRows(pendingRequests('transfer'));
    const activity=latest?'<article class="t64-activity-row">'+teamIcon('spark')+'<div><b>'+escaped(latest.name)+'</b><small>Takıma puan kazandırdı</small></div><strong>+10 puan</strong></article>':'<div class="t64-activity-empty">'+teamIcon('spark')+'<b>Henüz takım hareketi yok.</b></div>';
    const energy=bonus?'<article class="t64-activity-row t64-energy-row">'+teamIcon('spark')+'<div><b>Takım enerjisi</b><small>Kullanılabilir enerji</small></div><strong>+'+number(bonus)+'</strong></article>':'';
    sheet('Takım hareketleri',teamSheetHero(team,'Son takım etkinlikleri')+
      '<section class="t64-panel-group"><h3>Son hareket</h3>'+activity+energy+'</section>'+
      (requests?'<section class="t64-panel-group"><h3>Takım istekleri</h3>'+requests+'</section>':''),'activity');
  }
  function openTeamReward(){
    const points=Math.max(0,Number(snapshot?.points)||0), pct=Math.min(100,points/150*100);
    sheet('Takım sandığı','<section class="t64-sheet-hero t64-chest-hero"><img src="journey26/chest.webp" alt="Takım sandığı"><h3>Takım ödülü</h3><p>'+number(points)+' / 150 puan</p></section><div class="t64-meter"><i style="width:'+pct+'%"></i></div>'+
      (rewardRows()||'<p class="dm-team-gift-help">'+(points>=150?'Hedef tamamlandı. Ödül hakkı hazır olduğunda burada görünecek.':'Hedef tamamlanınca açılır.')+'</p>'),'reward');
  }

  function sheet(title, content, variant = '') {
    dialog?.close();
    const panel = document.createElement('dialog');
    panel.className='dm-team-sheet dm-t64-sheet'+(variant?' dm-team-'+(variant===true?'members':variant)+'-sheet':'');
    panel.setAttribute('aria-labelledby','dmTeamSheetTitle');
    const close = '<button type="button" data-team-action="close" aria-label="Kapat">×</button>';
    panel.innerHTML='<header><h2 id="dmTeamSheetTitle">'+escaped(title)+'</h2>'+close+
      '</header><p class="dm-team-error" role="status"></p><div class="dm-team-sheet-body">'+content+'</div>';
    panel.addEventListener('click', event => {
      const control=event.target.closest('[data-team-action]');
      if(control) void act(control);
    });
    panel.addEventListener('keydown', event => {
      const control=event.target.closest('[data-team-action][role="button"]');
      if(control&&(event.key==='Enter'||event.key===' ')){event.preventDefault();void act(control);}
    });
    panel.addEventListener('submit', event => {
      event.preventDefault();
      const data=Object.fromEntries(new FormData(event.target));
      void submit(event.target.dataset.form,data);
    });
    panel.addEventListener('close',()=>{
      if (panel.querySelector('#dmUserCard')) window.dmUserCard?.close(false);
      panel.remove();
      if(dialog===panel)dialog=null;
    });
    document.body.append(panel); dialog=panel; panel.showModal();
    return panel;
  }

  function teamForm(team) {
    const crests=Array.from({length:20},(_,i) => '<label><input type="radio" required name="crest" value="'+(i+1)+'"'+
      ((team?.crest || 1)===i+1?' checked':'')+' aria-label="Papi arması '+(i+1)+'">'+image(i+1)+'</label>').join('');
    return '<form data-form="'+(team?'edit':'create')+'"><label>Takım adı<input name="name" required minlength="3" maxlength="30" value="'+
      escaped(team?.name)+'"></label><fieldset><legend>Takım logosu</legend><div class="dm-team-crests">'+crests+
      '</div></fieldset><button type="submit">'+(team?'Değişiklikleri Kaydet':'Takım Oluştur')+'</button></form>';
  }

  function openMembers() {
    if (!snapshot?.team || owner!==token()) return;
    const {team, me, members} = snapshot;
    const ordered = [...members].sort((a,b) => Number(b.id===team.captain) - Number(a.id===team.captain));
    const rows = ordered.map(member => {
      const captain = member.id===team.captain;
      const canManage = team.captain===me && !captain;
      return '<li class="dm-team-roster-row">'+memberAvatar(member,40)+
        '<span class="dm-team-roster-person"><b>'+escaped(member.name)+'</b><small>'+
        (captain?'👑 Kaptan':'Üye')+'</small></span>'+
        (canManage?'<details class="dm-team-roster-actions"><summary aria-label="'+escaped(member.name)+' için üye işlemleri">⋯</summary>'+
          '<div class="dm-team-roster-menu">'+
            button('transfer','<span aria-hidden="true">👑</span> Kaptan Yap',member.id)+
            button('remove','<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="7" r="3"/><path d="M1 20v-2a7 7 0 0 1 14 0v2zm15-7h7v2h-7z"/></svg> Takımdan Kov',member.id)+
          '</div></details>':'')+'</li>';
    }).join('');
    const panel = sheet('Takım Üyeleri','<div class="t64-members-toolbar"><p class="dm-team-roster-count">'+members.length+' üye</p>'+teamInviteButton()+'</div>'+
      '<ul class="dm-team-roster">'+rows+'</ul>'+giftHelp,true);
    const menus = [...panel.querySelectorAll('.dm-team-roster-actions')];
    panel.addEventListener('click', event => {
      if (working && event.target.closest('summary')) event.preventDefault();
      for (const menu of menus) if (!menu.contains(event.target)) menu.open=false;
    });
    panel.addEventListener('keydown', event => {
      const menu = panel.querySelector('details[open]');
      if (!menu || event.key!=='Escape') return;
      event.preventDefault();
      menu.open=false;
      menu.querySelector('summary').focus();
    });
  }

  function settings() {
    if(!snapshot?.team)return;
    const {team, me, members}=snapshot;
    const captain=team.captain===me;
    const contributions=members.map(member=>'<div class="t64-contribution-row"><span class="t64-contribution-avatar">'+portrait(member.name,36,member.papi)+'</span><div><b>'+escaped(member.name)+'</b><small>'+(member.id===team.captain?'Kaptan':'Üye')+'</small></div><strong>'+number(member.points)+' puan</strong></div>').join('');
    const pending=(snapshot.outgoing||[]).map(item=>'<div class="t64-pending-row"><div><b>'+escaped(item.person)+'</b><small>'+
      (item.kind==='transfer'?'Kaptanlık teklifi bekliyor':'Takım daveti bekliyor')+'</small></div>'+button('withdraw','Geri Çek',item.id)+'</div>').join('');
    const action=(id,icon,title,sub)=>'<button type="button" class="t64-settings-action" data-team-action="'+id+'"'+(id==='invite'&&teamInviteState().full?' disabled aria-label="Üye Davet Et — Takım dolu"':'')+'>'+teamIcon(icon)+'<span><b>'+title+'</b><small>'+sub+'</small></span><span aria-hidden="true">›</span></button>';
    sheet('Takım Ayarları',teamSheetHero(team,members.length+' üye · '+(captain?'Kaptan':'Üye'))+
      (captain?'<section class="t64-panel-group"><h3>Takım yönetimi</h3>'+action('edit','flag','Takım adı ve logosu','Takım kimliğini düzenle')+action('invite','people','Üye Davet Et',teamInviteState().full?'Takım dolu':'Takımını büyüt')+'</section>':'')+
      '<section class="t64-panel-group"><h3>Haftalık üye katkıları</h3>'+contributions+'</section>'+
      (pending?'<section class="t64-panel-group"><h3>Bekleyen işlemler</h3>'+pending+'</section>':'')+
      '<section class="t64-panel-group t64-danger-group"><h3>Takım üyeliği</h3>'+action('leave','exit','Takımdan ayrıl','Üyeliğini sonlandır')+(captain?action('delete','trash','Takımı sil','Takımı kalıcı olarak kaldır'):'')+'</section>','settings');
  }

  function openTeamSearch() {
    sheet('Takıma Katıl',giftHelp+
      '<form data-form="search"><label>Takım ara<input name="name" maxlength="30" placeholder="Takım adı yaz…" autocomplete="off"></label><button type="submit">Ara</button></form>'+
      '<h3 style="margin:4px 0">Mevcut Takımlar</h3><div data-team-results aria-live="polite"></div>');
    return searchTeams('');
  }

  async function searchTeams(name) {
    const panel=dialog;
    const host=panel?.querySelector('[data-team-results]');
    if (!host) return;
    const version=++searchVersion;
    const identity=token();
    host.innerHTML='<p>Takımlar yükleniyor…</p>';
    panel.querySelector('.dm-team-error').textContent='';
    try {
      const result=await manage('search',{name:String(name || '').trim()});
      if (panel!==dialog || version!==searchVersion || identity!==token()) return;
      const rows=Array.isArray(result.rows)?result.rows:[];
      host.innerHTML=rows.map(row=>'<div class="dm-team-list-row">'+image(row.crest)+
        '<b>'+escaped(row.name)+'</b>'+
        (row.requested?
          '<span class="dm-team-invite-sent">Başvuruldu ✓</span>':
          button('team-card','İncele',row.id))+'</div>').join('')||
        '<p>Takım bulunamadı.</p>';
      if (rows.length===30) host.insertAdjacentHTML('beforeend','<p><small>İlk 30 takım gösteriliyor. Diğer takımları adlarıyla arayabilirsin.</small></p>');
    } catch (failure) {
      if (panel!==dialog || version!==searchVersion || identity!==token()) return;
      host.innerHTML=failure.profileField ? noticeHtml(failure,'retry-search','Takım aramayı')
        : '<p>'+escaped(failure.message)+'</p>'+button('retry-search','Tekrar Dene');
    }
  }

  async function submit(action, data) {
    if (action==='duel-invite') { dialog?.close();return window.dmLiveDuel?.invite(data.name,{team:true}); }
    if (action==='search') return searchTeams(data.name);
    if (working) return;
    const panel=dialog;
    const identity=token();
    working=true;
    try {
      snapshot=await manage(action,data);
      if (action==='remove' || action==='transfer') teamSwrWrite(token(), snapshot, awards, bonus);
      if (action==='join') {
        
        if (panel===dialog && panel?.querySelector('[data-team-results]')) {
          panel.querySelector('.dm-team-error').textContent='';
          for (const control of panel.querySelectorAll('[data-team-action="join"]')) {
            if (control.dataset.teamId===data.id)
              control.outerHTML='<span class="dm-team-invite-sent">Başvuruldu ✓</span>';
          }
        }
        refreshHome();
        window.yoToast?.('Katılma isteğin gönderildi.');
        return;
      }
      if (dialog===panel) {
        if (panel && Object.hasOwn(panel.dataset,'requestKind') && (action==='accept'||action==='reject')) {
          if (action==='accept') {
            panel.close();
            window.dmFriends?.showArena?.('team');
          } else openRequests(panel.dataset.requestKind);
          window.yoToast?.(action==='accept'?'İstek kabul edildi.':'İstek reddedildi.');
        } else if (action==='remove' || action==='transfer') {
          openMembers();
        } else dialog?.close();
      }
      refreshHome();
      if (action==='invite') window.yoToast?.('Takım daveti gönderildi.');
      if (action==='transfer') window.yoToast?.('Kaptanlık teklifi gönderildi.');
      if (action==='remove') window.yoToast?.('Üye takımdan çıkarıldı.');
    } catch (failure) {
      if (showProfileIssue(failure,identity)) return;
      const status=dialog?.querySelector('.dm-team-error');
      if (status) status.textContent=failure.message;
      else window.yoToast?.(failure.message);
    } finally { working=false; }
  }

  // Ranking displays the 15-day cycle and all-time totals; weekly team rewards stay independent.
  function resetRanking(identity=token()) {
    if(rankingOwner===identity)return;
    rankingOwner=identity;
    rankingStates = { cycle: freshRankState(), all: freshRankState() };
  }
  /* Altın Kraliyet canlı sayaçları (Takımlar: 15 gün, Ligler: Pazar 23:59 -> Pazartesi 00:01) */
  const IST_OFFSET = 3 * 3600000;
  const TEAM_ANCHOR_UTC = Date.UTC(2026, 11, 3, 21, 0, 0); // 2026-12-04 00:00:00 Europe/Istanbul
  const TEAM_CYCLE_MS = 15 * 86400000;
  const pad2 = n => String(Math.max(0, Math.floor(n))).padStart(2, '0');
  function remainingFor(kind) {
    const now = Date.now();
    if (kind === 'league') {
      const istNow = now + IST_OFFSET;
      const d = new Date(istNow);
      const dow = (d.getUTCDay() + 6) % 7; // Pazartesi=0 .. Pazar=6
      const monStartIst = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow, 0, 0, 0);
      const monResetIst = monStartIst + 60000; // Pazartesi 00:01:00
      if (istNow < monResetIst) return 0; // 00:00 - 00:01 sıfırlanma anı
      const sunEndIst = monStartIst + 7 * 86400000 - 1000; // Pazar 23:59:59
      return Math.max(0, sunEndIst - istNow);
    }
    const elapsed = Math.max(0, now - TEAM_ANCHOR_UTC);
    return TEAM_CYCLE_MS - (elapsed % TEAM_CYCLE_MS);
  }
  function splitMs(ms) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    return {
      d: pad2(Math.floor(sec / 86400)),
      h: pad2(Math.floor((sec % 86400) / 3600)),
      m: pad2(Math.floor((sec % 3600) / 60)),
      s: pad2(sec % 60)
    };
  }
  function royalSeasonBanner(kind) {
    const isLeague = kind === 'league';
    const t = splitMs(remainingFor(kind));
    const label = isLeague ? 'Hafta bitişine' : 'Sezon Bitişine';
    const copy = isLeague
      ? '<strong>Şampiyonlar Ligi’ni haftalık 1. bitirene</strong> <strong>Premium Pro</strong> hediye!'
      : 'Süre dolduğunda <strong>1. olan takımın</strong> tüm üyelerine <strong>Premium Pro</strong> hediye!';
    return '<div class="dm-royal-season" data-royal-timer="' + (isLeague ? 'league' : 'team') + '">' +
      '<div class="dm-royal-season-top">' +
        '<span class="dm-royal-season-label"><span aria-hidden="true">🏆</span> ' + label + '</span>' +
        '<span class="dm-royal-clock" aria-live="off">' +
          '<span class="dm-royal-pill"><b data-rt="d">' + t.d + '</b>g</span><span class="dm-royal-sep">:</span>' +
          '<span class="dm-royal-pill"><b data-rt="h">' + t.h + '</b>s</span><span class="dm-royal-sep">:</span>' +
          '<span class="dm-royal-pill"><b data-rt="m">' + t.m + '</b>d</span><span class="dm-royal-sep">:</span>' +
          '<span class="dm-royal-pill is-sec"><b data-rt="s">' + t.s + '</b>sn</span>' +
        '</span>' +
      '</div>' +
      '<div class="dm-royal-season-msg">' +
        '<span class="dm-royal-crown-badge" aria-hidden="true">👑</span>' +
        '<p>' + copy + '</p>' +
      '</div>' +
    '</div>';
  }
  function tickRoyalTimers() {
    const nodes = document.querySelectorAll('[data-royal-timer]');
    if (!nodes.length) return;
    nodes.forEach(node => {
      const t = splitMs(remainingFor(node.dataset.royalTimer));
      const set = (k, v) => { const el = node.querySelector('[data-rt="' + k + '"]'); if (el && el.textContent !== v) el.textContent = v; };
      set('d', t.d); set('h', t.h); set('m', t.m); set('s', t.s);
    });
  }
  setInterval(tickRoyalTimers, 1000);
  window.dmRoyalSeason = { banner: royalSeasonBanner, tick: tickRoyalTimers };

  function rankingTabsHtml() {
    return '<nav class="dm-team-ranking-tabs" style="grid-template-columns:repeat(2,minmax(0,1fr))" aria-label="Takım sıralaması dönemi">' +
      '<button type="button" data-team-action="ranking-tab" data-team-id="cycle" aria-pressed="' + (rankingMode === 'cycle') + '">15 Günlük</button>' +
      '<button type="button" data-team-action="ranking-tab" data-team-id="all" aria-pressed="' + (rankingMode === 'all') + '">Tüm Zamanlar</button>' +
    '</nav>';
  }

  function rankingMarkup() {
    resetRanking();
    const isCycle = rankingMode === 'cycle';
    const st = rankingStates[rankingMode];
    const header = rankingTabsHtml() + (isCycle
      ? royalSeasonBanner('team')
      : '<p class="dm-team-alltime-note"><span aria-hidden="true">👑</span> Tüm zamanların toplam takım puanları · <strong>Sıfırlanmaz</strong></p>');
    if(!token())return header+'<p class="dm-team-ranking-state">Takım sıralamasını görmek için giriş yap.</p>';
    if(st.error?.profileField) return header+noticeHtml(st.error,'ranking-refresh','Takım sıralamasını');
    const failure = st.error ? '<p class="dm-team-ranking-state" role="status">'+escaped(st.error.message)+'</p>'+button('ranking-refresh','Tekrar Dene') : '';
    if(st.rows===null) return header+(failure || '<p class="dm-team-ranking-state" role="status">Takımlar yükleniyor…</p>');
    if(!st.rows.length)return header+'<p class="dm-team-ranking-state">'+(isCycle?'Bu 15 günlük Yenilmezler döneminde henüz puan toplayan takım yok. İlk puanı sen kazandır!':'Henüz sıralamaya giren takım yok.')+'</p>';
    const myTeam=owner===token()?snapshot?.team?.id:null;
    return header+failure+
      '<ol class="dm-team-ranking-list">'+st.rows.map((row,i)=>{
        const self=myTeam!=null&&String(row.id)===String(myTeam);
        return '<li class="dm-team-ranking-row'+(i===0?' is-leader':'')+(self?' is-own-team':'')+'" data-place="'+(i+1)+'" data-team-action="team-card" data-team-id="'+escaped(row.id)+'" role="button" tabindex="0" aria-label="'+escaped(row.name)+' takım kartını aç">'+
          '<span class="dm-team-rank-number">'+(i===0?'<span class="dm-team-rank-crown" aria-hidden="true">♛</span>':'')+'<b>'+(i+1)+'</b></span>'+
          image(row.crest)+
          '<div class="dm-team-rank-name">'+(i===0?'<span class="dm-team-rank-leader-label">'+(isCycle?'YENİLMEZLER LİDERİ':'LİDER TAKIM')+'</span>':'')+'<b>'+escaped(row.name)+'</b>'+(self?'<small class="dm-team-rank-self">Takımın</small>':'')+'</div>'+
          '<span class="dm-team-rank-points"><strong>'+number(row.points)+'</strong><small>puan</small></span></li>';
      }).join('')+'</ol>';
  }
  function paintRanking() {
    for(const host of document.querySelectorAll('#tab-meduakis [data-team-ranking],dialog.dm-t64-sheet [data-team-ranking]'))host.innerHTML=rankingMarkup();
  }
  function refreshScores() {
    void load(true);
    rankingStates.cycle.time=0;
    rankingStates.all.time=0;
    if (document.querySelector('#tab-meduakis [data-team-ranking]')) {
      const st = rankingStates[rankingMode];
      if (st.request) {
        const identity=token();
        void st.request.catch(()=>{}).then(()=>{
          if (identity===token()) void loadRanking(true, rankingMode);
        });
      } else void loadRanking(true, rankingMode);
    }
  }

  async function openTeamCard(teamId) {
    if (!teamId) return;
    sheet('Takım Kartı', '<div class="dm-team-card-body"><p class="dm-team-card-loading" role="status">Takım bilgileri yükleniyor…</p></div>');
    const panel = dialog;
    const host = panel?.querySelector('.dm-team-card-body');
    if (!host) return;
    try {
      const res = await rpc('dm_team_card', { p_team: teamId });
      if (panel !== dialog || !host.isConnected) return;
      if (!res?.ok || !res.team) throw Error(res?.message || 'Takım bilgileri alınamadı.');
      const t = res.team;
      const capNum = t.capacity == null ? null : Number(t.capacity);
      const isFull = !!t.isFull || (capNum !== null && Number(t.memberCount) >= capNum);
      const capText = capNum ? (t.memberCount + ' / ' + capNum + ' Üye') : (t.memberCount + ' Üye · Sınırsız');
      const membersHtml = (Array.isArray(t.members) && t.members.length)
        ? '<ul class="dm-team-card-members">' + t.members.map(m =>
            '<li><span class="dm-tcm-name">' + portrait(m.name,28,m.papi) + (m.captain ? '<span aria-hidden="true">👑</span> ' : '') + escaped(m.name) + '</span>' +
            (m.captain ? '<small class="dm-tcm-role">Kaptan</small>' : '') + '</li>'
          ).join('') + '</ul>'
        : '<p class="dm-team-card-empty">Henüz üye bilgisi yok.</p>';
      let actionHtml = '';
      if (t.isMember) {
        actionHtml = '<div class="dm-team-card-status is-member">✓ Senin Takımın</div>';
      } else if (t.requested) {
        actionHtml = '<div class="dm-team-card-status is-sent">Katılma isteği gönderildi ✓</div>';
      } else if (t.hasOtherTeam) {
        actionHtml = '<div class="dm-team-card-status">Zaten başka bir takımdasın</div>';
      } else if (isFull) {
        actionHtml = '<div class="dm-team-card-status">Takım şu an dolu (' + capText + ')</div>';
      } else if (t.canJoin) {
        actionHtml = '<button type="button" class="dm-team-card-join" data-team-action="card-join" data-team-id="' + escaped(t.id) + '">🚀 Takıma Katıl</button>';
      }
      host.innerHTML =
        '<div class="dm-team-card-head">' +
          image(t.crest) +
          '<div class="dm-team-card-title">' +
            '<h3>' + escaped(t.name) + '</h3>' +
            '<span class="dm-team-card-count"><span aria-hidden="true">👥</span> ' + escaped(capText) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="dm-team-card-scores">' +
          '<div><small>🏆 Yenilmezler</small><strong>' + number(t.pointsCycle) + ' puan</strong></div>' +
          '<div><small>👑 Tüm Zamanlar</small><strong>' + number(t.pointsAll) + ' puan</strong></div>' +
        '</div>' +
        '<div class="dm-team-card-section-label">Takım Üyeleri (' + t.memberCount + ')</div>' +
        membersHtml +
        '<div class="dm-team-card-actions">' + actionHtml + '</div>' +
        '<p class="dm-team-error" role="alert"></p>';
    } catch (failure) {
      if (panel === dialog && host.isConnected) {
        host.innerHTML = '<p class="dm-team-error" role="alert">' + escaped(failure.message || 'Takım bilgileri yüklenemedi.') + '</p>';
      }
    }
  }

  function rankingHtml() {
    return '<section class="dm-team-ranking" data-team-ranking aria-label="Takım sıralaması">'+rankingMarkup()+'</section>';
  }
  async function loadRanking(force=false, mode=rankingMode) {
    const targetMode = mode === 'all' ? 'all' : 'cycle';
    const identity=token();resetRanking(identity);
    if(!identity)return;
    const st = rankingStates[targetMode];
    if(st.request)return;
    if(!force&&st.time&&Date.now()-st.time<60000)return;
    const request=Promise.resolve().then(()=> targetMode !== 'all' ? rpc('dm_team_cycle_ranking') : manage('ranking',{period:'all'}));
    st.request=request;st.error=null;if(rankingMode===targetMode)paintRanking();
    try{
      const result=await request;
      if(rankingOwner!==identity||token()!==identity||st.request!==request)return;
      if(result && result.ok === false) throw requestError(result, 'Takım sıralaması yüklenemedi.');
      const rows=result.rows;st.rows=Array.isArray(rows)?rows:[];st.time=Date.now();
    }catch(failure){
      if(rankingOwner===identity&&token()===identity&&st.request===request){st.error=failure;st.time=Date.now();}
    }finally{
      if(rankingOwner===identity&&token()===identity&&st.request===request){st.request=null;if(rankingMode===targetMode)paintRanking();}
    }
  }

  function inviteStudentRow(student, invited) {
    const {name, state} = student;
    const label = invited.has(name) || state === 'pending' ? 'Davet edildi ✓' :
      {self:'Sen', member:'Takımında', 'other-team':'Takımı var'}[state];
    const face = window.karakterSvg?.(name, 34) || (window.dmStarterAvatar?.(name,34)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
    return '<div class="dm-team-invite-row"><span class="dm-team-invite-avatar" '+(window.dmMemberAvatar?.attrs(name)||'')+'>' + face + '</span>' +
      '<div class="dm-team-invite-meta"><b>' + escaped(name) + '</b></div>' +
      (label
        ? '<span class="dm-team-invite-sent">' + label + '</span>'
        : '<button type="button" class="dm-team-invite-btn" data-team-action="invite-direct" data-team-id="' + escaped(name) + '">Davet Et</button>') +
      '</div>';
  }

  function openInviteSheet() {
    sheet('Üye Davet Et',
      '<label>Kullanıcı adı<input type="search" name="name" maxlength="80" autocomplete="off" placeholder="Kullanıcı adı yaz…"></label>' +
      '<div class="dm-team-invite-section"><div class="dm-team-invite-head"><strong>Tüm Öğrenciler</strong></div>' +
      '<p class="dm-team-invite-empty" data-team-invite-status role="status"></p>' +
      '<div class="dm-team-invite-list" data-team-invite-list></div>' +
      '<button type="button" data-team-invite-more hidden>Daha Fazla Göster</button></div>');
    const panel = dialog;
    const input = panel.querySelector('input[name="name"]');
    const host = panel.querySelector('[data-team-invite-list]');
    const status = panel.querySelector('[data-team-invite-status]');
    const more = panel.querySelector('[data-team-invite-more]');
    const identity = token();
    let cursor = null;
    let revision = 0;
    let debounce;

    async function loadPage(version) {
      if (version !== revision || panel !== dialog || identity !== token()) return;
      more.disabled = true;
      status.textContent = 'Öğrenciler yükleniyor…';
      try {
        const result = await rpc('dm_team_invite_students', {p_query:input.value.trim(), p_after:cursor});
        if (version !== revision || panel !== dialog || identity !== token()) return;

        const invited = new Set((snapshot?.outgoing || []).filter(item => item.kind === 'invite').map(item => item.person));
        host.insertAdjacentHTML('beforeend', result.rows.map(student => inviteStudentRow(student, invited)).join(''));
        cursor = result.next;
        more.hidden = !cursor;
        more.textContent = 'Daha Fazla Göster';
        status.textContent = host.childElementCount ? '' : 'Kullanıcı bulunamadı.';
      } catch (failure) {
        if (version !== revision || panel !== dialog || identity !== token()) return;
        if (showProfileIssue(failure,identity)) return;
        status.textContent = failure.message;
        more.hidden = false;
        more.textContent = 'Tekrar Dene';
      } finally {
        if (version === revision) more.disabled = false;
      }
    }

    input.addEventListener('input', () => {
      const version = ++revision;
      clearTimeout(debounce);
      cursor = null;
      host.replaceChildren();
      more.hidden = true;
      status.textContent = 'Öğrenciler aranıyor…';
      debounce = setTimeout(() => void loadPage(version), 250);
    });
    more.onclick = () => void loadPage(revision);
    panel.addEventListener('close', () => clearTimeout(debounce), {once:true});
    void loadPage(revision);
  }

  const papiDuel = {
    id:'papi',label:'Papi’ye Karşı Oyna',art:'friends-assets/papi-duel-petrol.webp',hue:185,teamPoints:true,
    launch:options=>window.dmLiveDuel?.startPapi(options)
  };

  function showTeamGameShelf(isDuel) {
    const shelf = window.dmDuelShelf;
    const games = (isDuel ? [...(shelf?.catalog() || []),papiDuel] : window.dmTeamSoloGames?.() || []).filter(game=>game.teamPoints===true);
    if (!shelf?.button || !games.length) {
      window.yoToast?.('Oyunlar yükleniyor. Birazdan tekrar dene.');
      return;
    }
    const panel = sheet(isDuel ? 'Takım Düelloları' : 'Takımın İçin Oyna',
      '<p class="dm-team-game-bonus"><span>Her puanlı oyunun hedefini tamamla ve takımına <strong>+10 puan</strong> kazandır. Puan vermeyen oyunlar Oyunlar sekmesinde bulunur.</span></p>'+
      '<div class="dm-team-game-shelf"><div class="dm-dv3-picker-list"></div></div>',isDuel ? 'duel' : 'premium');
    const list = panel.querySelector('.dm-dv3-picker-list');
    for (const game of games) {
      const button = shelf.button(game);
      const points = document.createElement('small');
      points.className = 'dm-team-game-points';
      const goals={live:'Galibiyet veya 6 doğru',papi:'Galibiyet veya 6 doğru',race:'Galibiyet veya %60 doğru','sentence-race':'Galibiyet',snow:'Galibiyet veya 6 doğru',fish:'Galibiyet veya 6 doğru',gallop:'Galibiyet veya 6 doğru',sapan:'Galibiyet',kafa:'Galibiyet · en az 1 gol','papi-dalga-sorfu':'3 doğru','kelime-golu':'%60 doğru','papi-sapan':'3 doğru','papi-dortnala':'Yarışı kazan'};
      points.textContent = '+10 puan · '+(goals[game.id]||'Hedefi tamamla');
      if(!game.teamPoints)points.style.opacity='.72';
      button.setAttribute('aria-label',game.label+' · '+points.textContent);
      button.append(points);
      button.onclick=async()=>{
        if (!panel.open) return;
        const options = {team:true};
        panel.close();
        try {
          if (!isDuel || game===papiDuel) await game.launch(options);
          else await shelf.launch(game.id,options);
        } catch {
          window.yoToast?.('Oyun açılamadı. Tekrar dene.');
        }
      };
      list.append(button);
    }
  }

  async function act(control) {
    const {teamAction:action,teamId:id}=control.dataset;
    const identity=token();
    try {
      switch(action) {
        case 'refresh': {
          control.disabled = true;
          try { await load(true); }
          finally { control.disabled = false; }
          return;
        }
        case 'complete-profile': dialog?.close(); return await window.kisiselBilgilerAc?.();
        case 'close': return dialog?.close();
        case 'ranking-open': sheet('Takım sıralaması',rankingHtml(),'ranking');return await loadRanking(false,rankingMode);
        case 'activity-open': return openTeamActivity();
        case 'reward-open': return openTeamReward();
        case 'request-card': {const item=pendingRequests().find(x=>String(x.id)===String(id));if(item)return openRequests(item.kind,item.id);return;}

        case 'create': return sheet('Takım Oluştur',giftHelp+teamForm(null),'crest');
        case 'edit': return sheet('Takım Adı ve Logosu',teamForm(snapshot.team),'crest');
        case 'settings': return settings();
        case 'members': return openMembers();
        case 'member-card': {
          const member = owner===identity && snapshot?.members.find(person=>person.id===id);
          if (member) return window.dmUserCard?.open(member.name,control,{teamMember: id===snapshot.me ? null : id});
          return;
        }
        case 'invite': return void openInviteSheet();
        case 'invite-direct': {
          if (working || !id) return;
          const panel = dialog;
          const status = panel?.querySelector('.dm-team-error');
          if (status) status.textContent = '';
          working = true;
          control.disabled = true;
          control.textContent = 'Gönderiliyor…';
          try {
            snapshot = await manage('invite', { name: id });
            refreshHome();
            if (panel === dialog) {
              for (const rowButton of panel.querySelectorAll('[data-team-action="invite-direct"]')) {
                if (rowButton.dataset.teamId === id)
                  rowButton.outerHTML = '<span class="dm-team-invite-sent">Davet edildi ✓</span>';
              }
            }
            window.yoToast?.(id + ' için takım daveti gönderildi.');
          } catch (failure) {
            control.disabled = false;
            control.textContent = 'Davet Et';
            if (showProfileIssue(failure,identity)) return;
            if (panel === dialog && status) status.textContent = failure.message;
            else window.yoToast?.(failure.message);
          } finally { working = false; }
          return;
        }
        case 'search': return openTeamSearch();
        case 'requests': return openRequests(id);
        case 'retry-search': return searchTeams(dialog?.querySelector('input[name="name"]')?.value);
        case 'join': {
          if (working || !id) return;
          control.disabled=true;
          control.textContent='Gönderiliyor…';
          await submit('join',{id});
          if (control.isConnected) {
            control.disabled=false;
            control.textContent='Başvur';
          }
          return;
        }
        case 'team-card': return void openTeamCard(id);
        case 'card-join': {
          if (working || !id) return;
          working = true;
          control.disabled = true;
          control.textContent = 'Gönderiliyor…';
          try {
            snapshot = await manage('join', { id });
            refreshHome();
            control.outerHTML = '<div class="dm-team-card-status is-sent">Katılma isteği gönderildi ✓</div>';
            window.yoToast?.('Takıma katılma isteğin gönderildi!');
          } catch (failure) {
            control.disabled = false;
            control.textContent = '🚀 Takıma Katıl';
            const status = dialog?.querySelector('.dm-team-error');
            if (status) status.textContent = failure.message;
            else window.yoToast?.(failure.message);
          } finally { working = false; }
          return;
        }
        case 'ranking-tab': {
          const next = id === 'all' ? 'all' : 'cycle';
          if (rankingMode !== next) {
            rankingMode = next;
            paintRanking();
          }
          return await loadRanking(false, next);
        }
        case 'ranking-refresh': return await loadRanking(true, rankingMode);
        case 'premium': return showTeamGameShelf(false);
        case 'duel': return showTeamGameShelf(true);
        case 'remove': {
          const member = snapshot?.members.find(person => person.id===id);
          if (!member || snapshot.team?.captain!==snapshot.me || id===snapshot.me || working) return;
          return sheet('Takımdan Kov','<p>'+escaped(member.name)+' takımdan çıkarılsın mı?</p><div class="dm-team-buttons">'+
            button('members','Vazgeç')+button('confirm-remove','Takımdan Kov',id)+'</div>',true);
        }
        case 'delete': case 'leave':
          return sheet(action==='delete'?'Takımı Sil':'Takımdan Ayrıl','<p>Bu işlemi onaylıyor musun?</p><div class="dm-team-buttons">'+
            button('close','Vazgeç')+button('confirm-'+action,'Onayla',id)+'</div>');
        case 'confirm-delete': case 'confirm-leave': case 'confirm-remove':
          return submit(action.slice('confirm-'.length),{id});
        case 'accept': case 'reject': case 'transfer': case 'withdraw': return submit(action,{id});
        case 'claim': {
          if (working) return;
          const award=awards[Number(id)]; if (!award) return;
          working=true;
          try {
            const result=await rpc('dm_team_rewards',{p_week:award.week,p_team:award.team});
            if(result.yo) window.dmApplyRewardState?.(result.yo,typeof aktifOgrenciAdi!=='undefined'?aktifOgrenciAdi:'');
            awards=result.awards||[];bonus=result.bonusEnergy;refreshHome();
            window.dmProgression?.refresh?.(true);
            sheet('Tebrikler','<section class="t64-celebrate">'+teamMascot()+'<h3>'+(award.claimed?'Enerji alındı!':'Takım ödülü alındı!')+'</h3><p>Takımınla birlikte başardın.</p></section>'+button('close','Takımıma dön'),'celebrate');
          } finally {working=false;}
          return;
        }
      }
    } catch (failure) { if (!showProfileIssue(failure,identity)) window.yoToast?.(failure.message); }
  }

  document.addEventListener('dm:login',()=>void load(true));
  document.addEventListener('dm:kisisel-bilgiler', () => {
    if (owner === token() && error?.profileField) void load(true);
    if (rankingOwner === token() && rankingStates[rankingMode].error?.profileField) void loadRanking(true);
  });
  document.addEventListener('dm:logout',()=>{owner='';snapshot=null;resetRanking('');announcedRequests.clear();dialog?.close();});
  let lastVisTeamLoad=0;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token()&&Date.now()-lastVisTeamLoad>30000){lastVisTeamLoad=Date.now();void load();}});
  setInterval(()=>{if(token()&&!document.hidden){paintExpiry();maybeOpenRequest();void load();}},60000);
  setTimeout(()=>{if(token()&&!document.hidden)void load();},1500);
  window.dmTeam={
    navigateRequests,
    html, load, act, settings, rankingHtml, loadRanking,
    energyGift: (recipient,amount=null) => rpc('dm_team_energy_gift',{p_recipient:recipient,p_amount:amount}),
    ticket:async kind=>(await manage('ticket',{kind})).ticket,
    premiumTicket(runId) {
      const identity=token();
      for(const [key,value] of premiumTickets)if(value.owner!==identity||value.until<Date.now())premiumTickets.delete(key);
      if(!premiumTickets.has(runId)){
        const request=manage('ticket',{kind:'premium'}).then(data=>data.ticket).catch(error=>{premiumTickets.delete(runId);throw error;});
        premiumTickets.set(runId,{owner:identity,until:Date.now()+14*60000,request});
      }
      return premiumTickets.get(runId).request;
    },
    refreshScores,
    credited:points=>{window.yoToast?.('Takımına +'+points+' puan');refreshScores();}
  };
})();
