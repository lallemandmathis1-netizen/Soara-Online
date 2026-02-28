Soara Web Canvas — Démarrage Windows (PowerShell)

1) Ouvre PowerShell dans le dossier du projet (là où il y a package.json).
2) Si npm est bloqué (ExecutionPolicy), utilise npm.cmd :

   npm.cmd install
   npm.cmd run dev

3) Ouvre http://localhost:3000

Carte :
- Remplace public/map.jpg par ta carte (garde le nom map.jpg)


Fix: world TDZ -> world declared with var.
