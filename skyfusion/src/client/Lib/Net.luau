-- Envoi des demandes au serveur. Le client ne transmet que des intentions, le serveur décide.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Notifier = require(script.Parent.Notifier)

local Net = {}
local remotes = ReplicatedStorage:WaitForChild("SkyFusionRemotes")
local request = remotes:WaitForChild("Request")
Net.remotes = remotes

-- Renvoie succès, résultat. Les messages du serveur sont affichés automatiquement.
function Net.call(action, ...)
	local ok, answer = pcall(request.InvokeServer, request, action, ...)
	if not ok or type(answer) ~= "table" then
		Notifier.show("Connexion instable. Réessaie.", "error")
		return false
	end
	if answer.message then
		Notifier.show(answer.message, if answer.ok then "success" else "error")
	end
	return answer.ok, answer.result
end

-- Même chose sans afficher de message (aperçus, chargements).
function Net.quiet(action, ...)
	local ok, answer = pcall(request.InvokeServer, request, action, ...)
	if not ok or type(answer) ~= "table" then
		return false, nil, "Connexion instable."
	end
	return answer.ok, answer.result, answer.message
end

return Net
