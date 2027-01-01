-- Lucky Block : cube arrondi avec une étoile lumineuse sur chaque face. Utilisé sur la carte et dans l'interface.
return function(cf, size, color, dark)
	local model = Instance.new("Model")
	model.Name = "LuckyBlock"
	local function block(cframe, dimensions, tint, material)
		local part = Instance.new("Part")
		part.Size = dimensions
		part.CFrame = cframe
		part.Color = tint
		part.Material = material or Enum.Material.SmoothPlastic
		part.Anchored = true
		part.CanCollide = false
		part.CanTouch = false
		part.CastShadow = false
		part.Parent = model
		return part
	end
	local core = block(cf, Vector3.new(size, size, size) * 0.94, color)
	core.Name = "Core"
	local edge = size * 0.16
	for _, axis in ipairs({ { Vector3.xAxis, Vector3.yAxis, Vector3.zAxis }, { Vector3.yAxis, Vector3.xAxis, Vector3.zAxis }, { Vector3.zAxis, Vector3.xAxis, Vector3.yAxis } }) do
		for _, a in ipairs({ -1, 1 }) do
			for _, b in ipairs({ -1, 1 }) do
				local offset = (axis[2] * a + axis[3] * b) * (size / 2 - edge / 3)
				block(cf * CFrame.new(offset), axis[1] * size * 1.02 + (axis[2] + axis[3]) * edge, dark)
			end
		end
	end
	for i = 0, 3 do
		local face = cf * CFrame.Angles(0, math.rad(90 * i), 0) * CFrame.new(0, 0, -size * 0.48)
		for s = 0, 1 do
			block(face * CFrame.Angles(0, 0, math.rad(45 * s)), Vector3.new(size * 0.38, size * 0.38, size * 0.08), Color3.fromRGB(255, 250, 225), Enum.Material.Neon)
		end
	end
	model.PrimaryPart = core
	return model
end
