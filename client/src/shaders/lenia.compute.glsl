#version 310 es

// Lenia cellular automata compute shader
layout(local_size_x = 8, local_size_y = 8, local_size_z = 1) in;

// Input/Output textures
layout(rgba32f, binding = 0) uniform image2D uCurrentState;
layout(rgba32f, binding = 1) uniform image2D uNextState;
layout(rgba32f, binding = 2) uniform image2D uEnvironment;

// Uniforms
uniform float uDeltaTime;
uniform float uTime;
uniform vec2 uWorldSize;

// Lenia parameters - can be made per-organism later
uniform float uKernelRadius;
uniform float uGrowthMean;
uniform float uGrowthStd;
uniform float uFeedingEfficiency;

// Gaussian kernel function
float gaussian(float x, float sigma) {
    return exp(-(x * x) / (2.0 * sigma * sigma)) / (sqrt(2.0 * 3.14159) * sigma);
}

// Sample texture with wrapping
vec4 sampleWrapped(image2D img, ivec2 coord) {
    ivec2 size = imageSize(img);
    coord = ivec2(mod(vec2(coord), vec2(size)));
    return imageLoad(img, coord);
}

// Lenia convolution kernel
float leniaKernel(vec2 offset, float radius) {
    float distance = length(offset);
    if (distance > radius) return 0.0;
    
    // Multi-ring kernel inspired by biological systems
    float r1 = radius * 0.3;
    float r2 = radius * 0.7;
    float r3 = radius;
    
    float w1 = gaussian(distance - r1, radius * 0.1);
    float w2 = gaussian(distance - r2, radius * 0.15);
    float w3 = gaussian(distance - r3, radius * 0.1);
    
    return w1 + w2 * 0.5 - w3 * 0.3;
}

// Growth function (bell curve)
float growthFunction(float x, float mean, float std) {
    return 2.0 * gaussian(x - mean, std) - 1.0;
}

void main() {
    ivec2 coord = ivec2(gl_GlobalInvocationID.xy);
    vec2 worldSize = uWorldSize;
    
    if (coord.x >= int(worldSize.x) || coord.y >= int(worldSize.y)) {
        return;
    }
    
    // Current state
    vec4 currentState = imageLoad(uCurrentState, coord);
    float currentValue = currentState.r;
    
    // Environment data
    vec4 envData = imageLoad(uEnvironment, coord);
    float food = envData.r;  // R1 resource
    float water = envData.g; // R2 resource
    float landType = envData.b;
    
    // Convolution with Lenia kernel
    float convolution = 0.0;
    float weightSum = 0.0;
    int kernelSize = int(ceil(uKernelRadius));
    
    for (int dy = -kernelSize; dy <= kernelSize; dy++) {
        for (int dx = -kernelSize; dx <= kernelSize; dx++) {
            vec2 offset = vec2(dx, dy);
            float weight = leniaKernel(offset, uKernelRadius);
            
            if (abs(weight) > 0.001) {
                ivec2 sampleCoord = coord + ivec2(dx, dy);
                vec4 neighborState = sampleWrapped(uCurrentState, sampleCoord);
                
                convolution += neighborState.r * weight;
                weightSum += abs(weight);
            }
        }
    }
    
    if (weightSum > 0.0) {
        convolution /= weightSum;
    }
    
    // Apply growth function
    float growth = growthFunction(convolution, uGrowthMean, uGrowthStd);
    
    // Add feeding effect
    float feedingBoost = (food * 0.5 + water * 0.3) * uFeedingEfficiency;
    growth += feedingBoost * 0.1;
    
    // Update state
    float newValue = currentValue + growth * uDeltaTime * 10.0;
    newValue = clamp(newValue, 0.0, 1.0);
    
    // Add some organic noise for visual interest
    float noise = sin(uTime + float(coord.x) * 0.1 + float(coord.y) * 0.1) * 0.01;
    newValue += noise;
    newValue = clamp(newValue, 0.0, 1.0);
    
    // Store result
    vec4 result = vec4(newValue, currentState.g, currentState.b, currentState.a);
    imageStore(uNextState, coord, result);
}