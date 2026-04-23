import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// Use gemini-2.0-flash-exp (fast and good)
const model = genAI.getGenerativeModel({ model: 'gemini-pro'  });

// 1. Detect Category from Title & Description
export async function detectCategory(title: string, description: string): Promise<string> {
  const prompt = `
    Analyze this help request and tell me the category.
    Categories: "Web Development", "Design", "Career", "Mobile Development", "Data Science", "Other"
    
    Title: "${title}"
    Description: "${description}"
    
    Return ONLY the category name, nothing else.
  `;
  
  try {
    const result = await model.generateContent(prompt);
    const category = result.response.text().trim();
    const validCategories = ['Web Development', 'Design', 'Career', 'Mobile Development', 'Data Science', 'Other'];
    return validCategories.includes(category) ? category : 'Other';
  } catch (error) {
    console.error('Category detection error:', error);
    return 'Other';
  }
}

// 2. Detect Urgency Level
export async function detectUrgency(title: string, description: string): Promise<'Low' | 'Medium' | 'High'> {
  const prompt = `
    Analyze this help request and tell me the urgency level.
    Urgency levels: "Low" (can wait days), "Medium" (needs help in 1-2 days), "High" (needs help urgently/today/tomorrow)
    
    Title: "${title}"
    Description: "${description}"
    
    Return ONLY the urgency level: Low, Medium, or High
  `;
  
  try {
    const result = await model.generateContent(prompt);
    const urgency = result.response.text().trim();
    if (urgency === 'Low' || urgency === 'Medium' || urgency === 'High') {
      return urgency;
    }
    return 'Medium';
  } catch (error) {
    console.error('Urgency detection error:', error);
    return 'Medium';
  }
}

// 3. Generate Smart Tags
export async function generateTags(title: string, description: string): Promise<string[]> {
  const prompt = `
    Generate 3-5 relevant tags for this help request.
    Tags should be single words or short phrases (max 2 words).
    Return ONLY comma-separated tags, nothing else.
    
    Title: "${title}"
    Description: "${description}"
  `;
  
  try {
    const result = await model.generateContent(prompt);
    const tagsText = result.response.text().trim();
    const tags = tagsText.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    return tags.slice(0, 5);
  } catch (error) {
    console.error('Tag generation error:', error);
    return [];
  }
}

// 4. Generate AI Summary for Request
export async function generateSummary(title: string, description: string): Promise<string> {
  const prompt = `
    Write a concise 1-2 sentence AI summary for this help request.
    Focus on the main problem and what kind of help is needed.
    
    Title: "${title}"
    Description: "${description}"
    
    Return ONLY the summary, nothing else.
  `;
  
  try {
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    console.error('Summary generation error:', error);
    return 'Help request that needs attention from community members with relevant expertise.';
  }
}

// 5. Rewrite Description (Improve clarity)
export async function rewriteDescription(title: string, description: string): Promise<string> {
  const prompt = `
    Rewrite this help request description to be clearer and more effective.
    Make it well-structured, professional, and easy to understand.
    Keep the same core information but improve clarity.
    
    Title: "${title}"
    Original Description: "${description}"
    
    Return ONLY the rewritten description, nothing else.
  `;
  
  try {
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    console.error('Description rewrite error:', error);
    return description;
  }
}

// 6. Get AI Insights for Dashboard/AI Center
export async function getAIInsights(allRequests: any[], allUsers: any[]) {
  const prompt = `
    Analyze this community platform data and provide insights.
    
    Requests: ${JSON.stringify(allRequests.slice(0, 20))}
    Users: ${JSON.stringify(allUsers.slice(0, 10))}
    
    Return a JSON object with:
    {
      "trendingCategory": "Most common category",
      "avgUrgency": "Average urgency level",
      "topHelper": "Name of user with most contributions",
      "recommendation": "One sentence recommendation for the community"
    }
  `;
  
  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return {
      trendingCategory: 'Web Development',
      avgUrgency: 'Medium',
      topHelper: 'Community Member',
      recommendation: 'Keep helping each other!'
    };
  } catch (error) {
    console.error('AI insights error:', error);
    return {
      trendingCategory: 'Web Development',
      avgUrgency: 'Medium',
      topHelper: 'Community Member',
      recommendation: 'Keep helping each other!'
    };
  }
}