--[[
	Version « à coller » : regroupe tous les scripts en 5 textes, dans build/a-coller/.
	Utilisation : lune run tools/bundle
]]
local fs = require("@lune/fs")
local OUT = "build/a-coller"

-- Petit `require` : les modules sont des fonctions rangées par chemin, et `script` est un faux arbre d'objets.
local RUNTIME = [==[
local Node = {}
Node.__index = Node
function Node:WaitForChild(name)
	return self[name]
end
Node.FindFirstChild = Node.WaitForChild
function Node:GetChildren()
	return self.Children
end
local realRequire = require
local function require(target)
	if type(target) ~= "table" then
		return realRequire(target)
	elseif target.Loader then
		if target.Result == nil then
			target.Result = target.Loader(target)
		end
		return target.Result
	end
	error("Module introuvable")
end
local root = setmetatable({ Children = {} }, Node)
local function define(path, loader)
	local node = root
	for name in string.gmatch(path, "[^/]+") do
		local child = rawget(node, name)
		if not child then
			child = setmetatable({ Name = name, Parent = node, Children = {} }, Node)
			node[name] = child
			table.insert(node.Children, child)
		end
		node = child
	end
	node.Loader = loader
end
]==]

local function files(dir, prefix, list)
	local names = fs.readDir(dir)
	table.sort(names)
	for _, name in ipairs(names) do
		if fs.isDir(dir .. "/" .. name) then
			files(dir .. "/" .. name, prefix .. name .. "/", list)
		else
			table.insert(list, { path = prefix .. string.gsub(string.gsub(name, "%.luau$", ""), "%.%a+$", ""), file = dir .. "/" .. name })
		end
	end
	return list
end

-- `skip` : sous-dossier rangé dans un autre texte ; `only` : un seul sous-dossier.
local function bundle(name, dir, title, head, tail, pick)
	local out = { "-- SKYFUSION — " .. title, RUNTIME, head }
	for _, entry in ipairs(files(dir, "", {})) do
		if pick and not pick(entry.path) then
			continue
		end
		local source = fs.readFile(entry.file)
		assert(not string.find(string.gsub(source, "%-%-%[%[", ""), "[[", 1, true), "texte long : " .. entry.file)
		source = string.gsub(source, 'ReplicatedStorage:WaitForChild%("SkyFusion"%)', "SkyFusionShared")
		source = string.gsub(source, "ReplicatedStorage%.SkyFusion%.", "SkyFusionShared.")
		-- Plus court, car Studio limite la taille d'un script : sans retraits ni lignes de commentaire.
		source = string.gsub("\n" .. source, "\n%s*%-%-%[%[.-%]%]", "\n")
		source = string.gsub(source, "\n%s+", "\n")
		source = string.gsub(source, "\n%-%-[^\n]*", "")
		source = string.gsub(source, "\nSkyFusionShared\n", "\n") -- une attente seule sur sa ligne n'est plus utile
		table.insert(out, string.format("-- ==================== %s ====================\ndefine(%q, function(script)%s\nend)\n", entry.path, entry.path, source))
	end
	table.insert(out, tail)
	local text = table.concat(out, "\n")
	assert(#text < 195000, name .. " est trop long pour Studio : " .. #text)
	fs.writeFile(OUT .. "/" .. name .. ".txt", text)
	print(name, #text .. " caractères")
end

if not fs.isDir(OUT) then
	fs.writeDir(OUT)
end

bundle("1_SkyFusion", "src/shared", "1/5 : ModuleScript nommé SkyFusion, dans ReplicatedStorage", "", "return root\n")

local SHARED = 'local SkyFusionShared = require(game:GetService("ReplicatedStorage"):WaitForChild("SkyFusion"))\n'
local function inside(folder, wanted)
	return function(path)
		return (string.sub(path, 1, #folder) == folder) == wanted
	end
end
bundle("4_Monde", "src/server", "4/5 : ModuleScript nommé SkyFusionMonde, dans ServerStorage", SHARED, "return root\n", inside("World/", true))
bundle("5_Panneaux", "src/client", "5/5 : ModuleScript nommé SkyFusionPanneaux, dans ReplicatedStorage", SHARED, "return root\n", inside("Panels/", true))
bundle("2_Serveur", "src/server", "2/5 : Script, dans ServerScriptService", SHARED .. [==[
-- Prépare un jeu vide : enlève le sol gris du modèle et règle la lumière.
do
	local Lighting = game:GetService("Lighting")
	for _, name in ipairs({ "Baseplate", "SpawnLocation" }) do
		local object = workspace:FindFirstChild(name)
		if object then
			object:Destroy()
		end
	end
	local function set(object, values)
		for key, value in pairs(values) do
			object[key] = value
		end
	end
	local function effect(class, values)
		local object = Lighting:FindFirstChildOfClass(class) or Instance.new(class)
		set(object, values)
		object.Parent = Lighting
	end
	set(Lighting, { Ambient = Color3.new(0.42, 0.46, 0.6), OutdoorAmbient = Color3.new(0.5, 0.55, 0.68), Brightness = 2.6, ClockTime = 13.4, GeographicLatitude = 28, ExposureCompensation = 0.1 })
	effect("Atmosphere", { Density = 0.22, Offset = 0.2, Color = Color3.new(0.78, 0.9, 1), Decay = Color3.new(0.55, 0.68, 0.95), Glare = 0.15, Haze = 1.2 })
	effect("BloomEffect", { Intensity = 0.55, Size = 26, Threshold = 1.35 })
	effect("ColorCorrectionEffect", { Brightness = 0.02, Contrast = 0.08, Saturation = 0.18 })
	effect("SunRaysEffect", { Intensity = 0.06, Spread = 0.8 })
end
root.World = require(game:GetService("ServerStorage"):WaitForChild("SkyFusionMonde")).World
]==], "require(root.Main)\n", inside("World/", false))

bundle("3_Interface", "src/client", "3/5 : LocalScript, dans StarterPlayer > StarterPlayerScripts", SHARED .. [==[
local gui = Instance.new("ScreenGui")
do
	local Players = game:GetService("Players")
	local player = Players.LocalPlayer
	local playerGui = player:WaitForChild("PlayerGui")
	local old = playerGui:FindFirstChild("SkyFusionUI")
	if old then
		old:Destroy()
	end
	gui.Name = "SkyFusionUI"
	gui.ResetOnSpawn = false
	gui.IgnoreGuiInset = true
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.DisplayOrder = 10
	gui.Parent = playerGui
	playerGui.ScreenOrientation = Enum.ScreenOrientation.LandscapeSensor
	player.CameraMaxZoomDistance = 90
end
function Node.FindFirstAncestorOfClass()
	return gui
end
]==], [==[
local pages = require(game:GetService("ReplicatedStorage"):WaitForChild("SkyFusionPanneaux"))
pages.Lib, root.Panels = root.Lib, pages.Panels -- les deux textes forment un seul arbre
require(root.UIController)
]==], inside("Panels/", false))

-- L'installateur tient sur une ligne : la barre de commande de Studio n'en accepte souvent qu'une.
local installer = string.gsub("\n" .. fs.readFile("tools/installer.luau"), "\n%-%-[^\n]*", "")
installer = string.gsub(string.gsub(installer, "%s+", " "), "^ ", "")
fs.writeFile(OUT .. "/UN_SEUL_SCRIPT.txt", installer)
print("UN_SEUL_SCRIPT", #installer .. " caractères")
