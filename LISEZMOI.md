# Front du chatbot (branche feature-other-anomalies-integration)

Chaque fichier est rangé au même chemin que dans le projet `ai-inspection-front`.

| Fichier | Rôle |
|---|---|
| `src/app/api/chatbot/route.ts` | Route serveur Next : reçoit le message du navigateur et l'envoie à l'API du chatbot (`CHATBOT_URL`), en streaming |
| `src/components/chatbot/use-chatbot.ts` | Hook React : envoi du message, lecture du flux (progress / token / done), réinitialisation |
| `src/components/chatbot/format-message.tsx` | Affichage des réponses : markdown et tableaux triables |
| `src/components/shared/ai-trainer-chat.tsx` | Fenêtre de discussion (agrandir, réinitialiser, saisie) |
| `src/components/shared/ai-trainer-fab.tsx` | Bouton flottant qui ouvre la fenêtre |
| `src/components/shared/ai-trainer-preferences.ts` | Préférences enregistrées (ouvert / fermé, taille) |
| `textes_aiTrainer_fr_en_ar.json` | Section `aiTrainer` à garder dans `src/messages/fr.json`, `en.json` et `ar.json` |

## Branchements ailleurs dans le projet
- `src/app/[locale]/(dashboard)/layout.tsx` : `import { AiTrainerFab } from "@/components/shared/ai-trainer-fab";` puis `<AiTrainerFab />`
- `package.json` : `"react-markdown": "^10.1.0"` et `"remark-gfm": "^4.0.1"`
- `.env.local` : `CHATBOT_URL=http://ai-inspection-chatbot:8100`
- `docker-compose.yml` (service front) : `CHATBOT_URL: ${CHATBOT_URL:-http://ai-inspection-chatbot:8100}` et le réseau `ai_inspection_net`
