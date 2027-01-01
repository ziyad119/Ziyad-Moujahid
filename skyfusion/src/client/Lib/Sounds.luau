-- Sons et musique, avec les réglages du joueur.
local SoundService = game:GetService("SoundService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("SkyFusion").Config.Sounds)

local Sounds = { enabled = true }
local loaded = {}
local music

function Sounds.play(name)
	local entry = Config[name]
	if not Sounds.enabled or type(entry) ~= "table" then
		return
	end
	local sound = loaded[name]
	if not sound then
		sound = Instance.new("Sound")
		sound.Name = "SkyFusion_" .. name
		sound.SoundId = entry.id
		sound.Volume = entry.volume
		sound.PlaybackSpeed = entry.speed or 1
		sound.Parent = SoundService
		loaded[name] = sound
	end
	SoundService:PlayLocalSound(sound)
end

function Sounds.setMusic(enabled)
	if Config.Music == "" then
		return
	end
	if not music then
		music = Instance.new("Sound")
		music.Name = "SkyFusion_Music"
		music.SoundId = Config.Music
		music.Looped = true
		music.Volume = 0.3
		music.Parent = SoundService
	end
	if enabled and not music.IsPlaying then
		music:Play()
	elseif not enabled then
		music:Stop()
	end
end

return Sounds
