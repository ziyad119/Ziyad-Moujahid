-- Installateur : à coller dans la barre de commande de Studio (pas dans un script).
-- Il télécharge les 5 textes de build/a-coller et crée les 5 scripts. tools/bundle en fait une seule ligne.
local url = "https://raw.githubusercontent.com/ziyad119/Ziyad-Moujahid/f5fc57d893dfdd7e28d2ba463c3653b28b2cdc25/skyfusion/build/a-coller/"
local http = game:GetService("HttpService")
local storage, secret, server, player = game:GetService("ReplicatedStorage"), game:GetService("ServerStorage"), game:GetService("ServerScriptService"), game:GetService("StarterPlayer").StarterPlayerScripts
local list = { { "1_SkyFusion", 104839, "ModuleScript", "SkyFusion", storage }, { "2_Serveur", 125996, "Script", "SkyFusionServeur", server }, { "3_Interface", 108268, "LocalScript", "SkyFusionInterface", player }, { "4_Monde", 77680, "ModuleScript", "SkyFusionMonde", secret }, { "5_Panneaux", 90513, "ModuleScript", "SkyFusionPanneaux", storage } }
local before = http.HttpEnabled
pcall(function() http.HttpEnabled = true end)
local ok, problem = pcall(function()
	for _, item in ipairs(list) do
		item.text = http:GetAsync(url .. item[1] .. ".txt")
		assert(#item.text == item[2], "fichier incomplet : " .. item[1])
	end
end)
pcall(function() http.HttpEnabled = before end)
if ok then
	local history = game:GetService("ChangeHistoryService")
	history:SetWaypoint("Avant SKYFUSION")
	for _, place in ipairs({ storage, secret, server, player }) do
		for _, object in ipairs(place:GetChildren()) do
			if object:IsA("LuaSourceContainer") and string.sub(object.Source, 1, 12) == "-- SKYFUSION" then object:Destroy() end
		end
	end
	for _, old in ipairs({ storage:FindFirstChild("SkyFusion") or false, server:FindFirstChild("SkyFusionServer") or false, game:GetService("StarterGui"):FindFirstChild("SkyFusionUI") or false }) do
		if old then old:Destroy() end
	end
	for _, item in ipairs(list) do
		local object = Instance.new(item[3])
		object.Name = item[4]
		object.Source = item.text
		object.Parent = item[5]
	end
	local map = workspace:FindFirstChild("SkyFusionMap")
	if map then map:Destroy() end
	history:SetWaypoint("SKYFUSION")
	print("SKYFUSION est installé ! Appuie sur Play.")
else
	warn("SKYFUSION : installation impossible. " .. tostring(problem))
end
