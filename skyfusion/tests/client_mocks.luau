-- Imitations propres au client : interface, animations, caméra, et liaison directe avec le vrai serveur.
local roblox = require("@lune/roblox")
local task = require("@lune/task")
local env = require("./env")
local mocks = require("./mocks")

local client = { viewport = roblox.Vector2.new(1280, 720), touch = false, calls = {}, sounds = {} }

-- Copie les données comme le réseau de Roblox : aucune table partagée, ni table mixte, ni liste à trous.
local function transport(value, path)
	if type(value) ~= "table" then
		assert(type(value) ~= "function" and type(value) ~= "thread", "valeur non transmissible : " .. path)
		return value
	end
	local result, count, text = {}, 0, false
	for key, item in pairs(value) do
		if type(key) == "number" then
			count += 1
		else
			assert(type(key) == "string", "clé non transmissible : " .. path)
			text = true
		end
		result[key] = transport(item, path .. "." .. tostring(key))
	end
	assert(not (count > 0 and text), "table mixte : " .. path)
	assert(count == #value, "liste à trous : " .. path)
	return result
end

function client.install(game, player)
	env.signalOf(game, "Loaded")
	roblox.implementMethod("DataModel", "IsLoaded", function()
		return true
	end)
	roblox.implementMethod("StarterGui", "SetCoreGuiEnabled", function() end)
	local function signal(class, name)
		roblox.implementProperty(class, name, function(self)
			return env.signalOf(self, name)
		end, function() end)
	end
	for _, name in ipairs({ "Activated", "MouseButton1Down", "MouseButton1Up" }) do
		signal("GuiButton", name)
	end
	signal("GuiObject", "MouseEnter")
	signal("GuiObject", "MouseLeave")
	signal("TextBox", "FocusLost")
	signal("RunService", "RenderStepped")
	signal("RemoteEvent", "OnClientEvent")
	signal("UserInputService", "InputBegan")

	env.globals.TestClient = client
	env.globals.TweenInfo = {
		new = function(seconds, style, direction)
			assert(type(seconds) == "number" and (style == nil or style.EnumType) and (direction == nil or direction.EnumType), "TweenInfo invalide")
			return { seconds = seconds }
		end,
	}
	client.player = player
	env.substitutions = {
		["camera.ViewportSize"] = "TestClient.viewport",
		["UserInputService.TouchEnabled"] = "TestClient.touch",
		["UserInputService.KeyboardEnabled"] = "(not TestClient.touch)",
		["Players.LocalPlayer"] = "TestClient.player",
		[":Destroy()"] = ":TestDestroy()",
	}

	local function method(class, name, fn)
		roblox.implementMethod(class, name, fn)
	end
	-- Dans Roblox, un objet détruit reste lisible et tous ses descendants perdent leur parent.
	method("Instance", "TestDestroy", function(self)
		for _, item in ipairs(self:GetDescendants()) do
			item.Parent = nil
		end
		self.Parent = nil
	end)
	method("Workspace", "GetServerTimeNow", function()
		return mocks.os.time()
	end)
	method("Instance", "GetPropertyChangedSignal", function(self, name)
		return env.signalOf(self, "Changed_" .. name)
	end)
	method("CollectionService", "GetInstanceAddedSignal", function(self, tag)
		return env.signalOf(self, "Added_" .. tag)
	end)
	method("CollectionService", "GetInstanceRemovedSignal", function(self, tag)
		return env.signalOf(self, "Removed_" .. tag)
	end)
	method("ParticleEmitter", "Emit", function() end)
	method("SoundService", "PlayLocalSound", function(_, sound)
		client.sounds[sound.Name] = (client.sounds[sound.Name] or 0) + 1
	end)
	-- Une animation pose directement sa valeur finale ; les propriétés sont donc vérifiées par Lune.
	method("TweenService", "Create", function(_, object, info, goal)
		assert(info, "TweenInfo manquant")
		return {
			Play = function()
				for name, target in pairs(goal) do
					object[name] = target
				end
			end,
		}
	end)
	method("RemoteFunction", "InvokeServer", function(self, action, ...)
		client.calls[action] = (client.calls[action] or 0) + 1
		client.last = action
		local answer = self.OnServerInvoke(player, action, table.unpack(transport({ ... }, action), 1, select("#", ...)))
		answer = transport(answer, action)
		client.answer = answer
		return answer
	end)
	function mocks.onFire(event, target, ...)
		if target == nil or target == player then
			env.signalOf(event, "OnClientEvent"):Fire(table.unpack(transport({ ... }, event.Name)))
		end
	end

	if not game:GetService("Workspace").CurrentCamera then
		local camera = roblox.Instance.new("Camera")
		camera.Parent = game:GetService("Workspace")
		game:GetService("Workspace").CurrentCamera = camera
	end
	-- Comme Roblox : copie StarterGui dans PlayerGui.
	local playerGui = roblox.Instance.new("PlayerGui")
	playerGui.Name = "PlayerGui"
	playerGui.Parent = player
	local gui = game:GetService("StarterGui"):FindFirstChild("SkyFusionUI"):Clone()
	gui.Parent = playerGui
	client.gui, client.playerGui = gui, playerGui

	client.running = true
	task.spawn(function()
		while client.running do
			env.signalOf(game:GetService("RunService"), "RenderStepped"):Fire(1 / 30)
			task.wait(0.04)
		end
	end)
	return gui
end

function client.click(button)
	env.signalOf(button, "MouseButton1Down"):Fire()
	env.signalOf(button, "MouseButton1Up"):Fire()
	env.signalOf(button, "Activated"):Fire()
end

return client
