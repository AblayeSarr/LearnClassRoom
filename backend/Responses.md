Question:
Donner dans l'ordre tout les middlewares traversés par une requete post vers `/api/auth/register` de app.ts jusqu'au controller conserné:

Reponse:
requestId	
pinoHttp()
helmet()
cors()
express.json()
express.urlencoded()
createRateLimiter()
registerLimiter
validateBody(registerSchema)
asyncHandler(AuthController.register)

Question: 
Expliquer pourquoi authenticate n'est pas executé:

Reponse:
authenticate n'est pas exécuté pour la route POST /api/auth/register parce qu'il est déclaré après les routes publiques dans auth.routes.ts.

Question:
{
    "name": "   Awa  Ndiaye  ",
    "email": "AWA@EXEMPLE.COM",
    "password": "passer1234",
    "password_confirmation": "passer1234",
    "role": "admin"
}
Pour cette requete données les valeurs recues par le services authService.register():

Reponse:
Le service AuthService.register() ne reçoit aucune donnée.

Question:
Expliquer ce qui arrive au champ role et le pourquoi le compte creer va rester un compte apprenant:

Reponse:
Parce qu'il n'est pas déclaré dans registerSchema, aussi la valeur "admin" est supprimé par la validation Zod.

Question:
Citer les quatres tables normalement alimentées apres une inscription reussie :

Reponse:
users(en clair ou sous forme de hash),
one_time_tokens(hashPassword()), 
refresh_tokens(hashé), 
auth_audit_events(email_hash,password_hash)

Qestion:
Pourquoi findByEmail ne suffit-il pas pour garantir l'unitieLe service AuthService.register() ne reçoit aucune donnée.té de l'email, quelle autre protection exite et quelle erreur peut-elle produire:

Reponse:
findByEmail() ne suffit pas à cause des inscriptions simultanées.
La protection supplémentaire est la contrainte UNIQUE sur l'e-mail dans MySQL.
S'il y'a doublon, elle déclenche une UniqueConstraintError, qui produit une réponse HTTP 409 Conflict.

Question: 
Apres une inscription reussie le terminal doit afficher un log structuré:
-l'identifiant du compe
-le nom du compte
-le message nouveau compte creer
Containte: 
-aucun log si l'inscription echoue
-aucun mot de passe, email ou jeton dans ce log 
-utiliser le logger du projet pas de console.log

Reponse: 
{
  "level": 30,
  "userId": "uuid-du-compte",
  "name": "Awa Ndiaye",
  "msg": "Nouveau compte créé"
}

Question: 
la reponse 201 created doit contenir LOCATION : /api/user/{id-nouvelle-utilisateur}

Reponse: 
response.setHeader(
  'Location',
  `/api/user/${result.user.id}`
)

return sendSuccess(response, result, 201)

Question:
toutes les reponse creer par la fonction sendSuccess() doivent inclure l'identifiant deja placé dans l'entete x-request-id:
{
  "success" : "true",
 "data": {},
"request-id": on donne l'id
}
Reponse: 
{
  "success": true,
  "data": {},
  "request-id": "identifiant-unique-de-la-requete"
}