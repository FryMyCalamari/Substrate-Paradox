#version 310 es

// Environment update compute shader
layout(local_size_x = 8, local_size_y = 8, local_size_z = 1) in;

// Environment textures
layout(rgba32f, binding = 0) uniform image2D uCurrentEnvironment;
layout(rgba32f, binding = 1) uniform image2D uNextEnvironment;

// Uniforms
uniform float uDeltaTime;
uniform float uTime;
uniform vec2 uWorldSize;
uniform float uFoodAmount;
uniform float uWaterAmount;
uniform float uDiffusionRate;

// Smooth sampling function
vec4 sampleWrapped(image2D img, ivec2 coord) {
    ivec2 size = imageSize(img);
    coord = ivec2(mod(vec2(coord), vec2(size)));
    return imageLoad(img, coord);
}

// Diffusion with 9-point stencil for smoother results
vec2 diffuseResources(ivec2 coord) {
    vec4 center = imageLoad(uCurrentEnvironment, coord);
    
    // 9-point stencil for smooth diffusion
    vec2 sum = center.rg * 4.0;
    
    // Direct neighbors (weight 2)
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(-1, 0)).rg * 2.0;
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(1, 0)).rg * 2.0;
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(0, -1)).rg * 2.0;
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(0, 1)).rg * 2.0;
    
    // Diagonal neighbors (weight 1)
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(-1, -1)).rg;
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(1, -1)).rg;
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(-1, 1)).rg;
    sum += sampleWrapped(uCurrentEnvironment, coord + ivec2(1, 1)).rg;
    
    // Normalize
    sum /= 16.0;
    
    // Apply diffusion
    vec2 diffused = mix(center.rg, sum, uDiffusionRate * uDeltaTime * 2.0);
    
    return diffused;
}

void main() {
    ivec2 coord = ivec2(gl_GlobalInvocationID.xy);
    vec2 worldSize = uWorldSize;
    
    if (coord.x >= int(worldSize.x) || coord.y >= int(worldSize.y)) {
        return;
    }
    
    vec4 currentEnv = imageLoad(uCurrentEnvironment, coord);
    float food = currentEnv.r;      // R1
    float water = currentEnv.g;     // R2
    float landType = currentEnv.b;  // Land/Water type
    float generation = currentEnv.a; // Generation rate
    
    // Apply resource diffusion for smoother distribution
    vec2 diffused = diffuseResources(coord);
    food = diffused.r;
    water = diffused.g;
    
    // Resource generation based on terrain
    float foodGenRate = landType > 0.5 ? 0.015 : 0.005; // Land generates more food
    float waterGenRate = landType > 0.5 ? 0.005 : 0.020; // Water generates more water
    
    // Apply generation multipliers from settings
    foodGenRate *= uFoodAmount;
    waterGenRate *= uWaterAmount;
    
    // Generate resources with smooth variation
    float timeOffset = uTime + float(coord.x) * 0.1 + float(coord.y) * 0.1;
    float foodVariation = 0.8 + 0.4 * sin(timeOffset * 0.5);
    float waterVariation = 0.8 + 0.4 * cos(timeOffset * 0.3);
    
    food += foodGenRate * foodVariation * uDeltaTime;
    water += waterGenRate * waterVariation * uDeltaTime;
    
    // Clamp resources to reasonable ranges
    food = clamp(food, 0.0, 1.0);
    water = clamp(water, 0.0, 1.0);
    
    // Store result
    vec4 result = vec4(food, water, landType, generation);
    imageStore(uNextEnvironment, coord, result);
}