export const generateGradient = (email: string): string => {
    if (!email) return 'linear-gradient(to right, #000000, #434343)';

    const gradients: string[] = [
        'linear-gradient(135deg, #0061ff, #5596ff)',
        'linear-gradient(135deg, #696eff, #9194ff)',
        'linear-gradient(135deg, #ff5858, #ffc8c8)',
        'linear-gradient(135deg, #30c67c, #82f4b1)',
        'linear-gradient(135deg, #d3321d, #ffcf67)',
    ];

    const hash: number = email
        .split('')
        .reduce((acc, char) => char.charCodeAt(0) + ((acc << 5) - acc), 0);

    const index: number =
        ((hash % gradients.length) + gradients.length) % gradients.length;

    return gradients[index];
};
