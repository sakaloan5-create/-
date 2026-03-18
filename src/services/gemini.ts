import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

export interface AdCopy {
  headline: string;
  primaryText: string;
  description: string;
  callToAction: string;
}

const getApiKey = () => {
  return process.env.API_KEY || process.env.GEMINI_API_KEY || "";
};

const checkApiKey = async () => {
  if (typeof window !== 'undefined' && window.aistudio) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
    }
  }
};

export const generateAdCopy = async (productDescription: string, industry: string = '通用'): Promise<AdCopy> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const prompt = `你是一个专业的广告文案专家。请根据以下产品描述，为${industry}行业创作一段极具转化力的广告文案：
  产品描述：${productDescription}
  
  请以 JSON 格式返回结果，包含以下键：
  - headline: 吸引人的标题 (15字以内)
  - primaryText: 核心广告正文 (100字以内)
  - description: 补充描述 (30字以内)
  - callToAction: 行动呼吁词 (如：立即购买、了解更多)
  
  要求：文案必须符合${industry}行业的调性，专业且具有煽动性，必须使用中文。`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text || "{}");
};

export const optimizeAdCopy = async (previousCopy: AdCopy, instructions: string, industry: string = '通用'): Promise<AdCopy> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const prompt = `你是一个专业的广告优化师。请根据以下优化要求，对${industry}行业的现有广告文案进行调整和优化：
  
  现有文案：
  标题：${previousCopy.headline}
  正文：${previousCopy.primaryText}
  描述：${previousCopy.description}
  行动呼吁：${previousCopy.callToAction}
  
  优化要求：${instructions}
  
  请以 JSON 格式返回优化后的结果，包含相同的键：headline, primaryText, description, callToAction。
  保持专业性，且必须符合${industry}行业的风格，必须使用中文。`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text || "{}");
};

export const generateAdImage = async (prompt: string, industry: string = '通用'): Promise<string[]> => {
  await checkApiKey();
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  // Generate 3 different styles in parallel
  const styles = [
    `${industry}行业现代简约风`,
    `${industry}行业生活化真实场景`,
    `${industry}行业高端奢华质感`
  ];

  const imagePromises = styles.map(style => 
    ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `一张专业的、高质量的广告图片。行业：${industry}。主题：${prompt}。风格：${style}。具有商业美感，符合行业审美，色彩协调。`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    })
  );

  const responses = await Promise.all(imagePromises);
  const imageUrls: string[] = [];

  for (const response of responses) {
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        imageUrls.push(`data:image/png;base64,${part.inlineData.data}`);
        break;
      }
    }
  }

  if (imageUrls.length === 0) throw new Error("Failed to generate images");
  return imageUrls;
};

export const optimizeAdImage = async (previousImageBase64: string, instructions: string, industry: string = '通用'): Promise<string> => {
  await checkApiKey();
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const base64Data = previousImageBase64.split(',')[1];
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: 'image/png',
          },
        },
        {
          text: `请根据以下优化要求，对这张${industry}行业的广告图片进行调整：${instructions}。保持行业美感，确保优化后的图片仍然符合广告素材的要求。`,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to optimize image");
};

export const generateAdScript = async (productDescription: string, requirements: string, industry: string = '通用'): Promise<string[]> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const prompt = `请根据以下产品描述 and 要求，为${industry}行业生成 3 段不同风格的专业短视频口播稿：
  产品描述：${productDescription}
  特殊要求：${requirements}
  
  风格要求：
  1. 风格一：专业严谨，突出${industry}行业的功能和逻辑。
  2. 风格二：幽默风趣，通过段子或反转吸引注意。
  3. 风格三：情感共鸣，触达${industry}行业用户的痛点。

  请以 JSON 数组格式返回，每个元素是一个字符串。
  要求：文案具有吸引力，口语化，字数在100-200字之间，必须使用中文。`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    }
  });

  try {
    const scripts = JSON.parse(response.text || "[]");
    return Array.isArray(scripts) ? scripts : [response.text || ""];
  } catch (e) {
    return [response.text || ""];
  }
};

export const optimizeAdScript = async (previousScript: string, instructions: string, industry: string = '通用'): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const prompt = `你是一个专业的短视频脚本优化师。请根据以下优化要求，对${industry}行业的现有口播稿进行调整和优化：
  
  现有口播稿：
  "${previousScript}"
  
  优化要求：${instructions}
  
  要求：保持吸引力，口语化，符合${industry}行业调性，字数在100-200字之间，必须使用中文。`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });

  return response.text || "";
};

export const generateAvatarImage = async (requirements: string): Promise<string> => {
  await checkApiKey();
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: `一张专业的、高质量的数字人/模特形象照。要求：${requirements}。背景简洁，光影自然，面部清晰，适合作为视频口播的主角。`,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "3:4",
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to generate avatar image");
};

export const generateAdVideo = async (prompt: string, avatarImage?: string, script?: string): Promise<string> => {
  await checkApiKey();
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  const videoPrompt = `一段专业的一口播（Talking Head）风格商业广告视频。
  画面中是一位专业的演讲者（形象参考提供的图片）正在向观众介绍产品。
  产品主题：${prompt}
  口播内容：${script || "介绍产品优势"}
  画面要求：高制作水准，光影自然，人物口型自然，背景简洁专业。`;

  const config: any = {
    model: 'veo-3.1-fast-generate-preview',
    prompt: videoPrompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '9:16'
    }
  };

  if (avatarImage) {
    const base64Data = avatarImage.split(',')[1];
    config.image = {
      imageBytes: base64Data,
      mimeType: 'image/png'
    };
  }

  try {
    let operation = await ai.models.generateVideos(config);

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Failed to generate video");

    const response = await fetch(downloadLink, {
      method: 'GET',
      headers: {
        'x-goog-api-key': getApiKey(),
      },
    });
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error: any) {
    if (error.message?.includes("Requested entity was not found")) {
      if (typeof window !== 'undefined' && window.aistudio) {
        await window.aistudio.openSelectKey();
      }
      throw new Error("请重新选择有效的 API Key 后重试。");
    }
    throw error;
  }
};
