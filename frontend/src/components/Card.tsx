// import React from 'react';
//
// interface CardProps {
//     title: string;
//     description?: string;
//     image?: string;
//     actions?: {
//         label: string;
//         onClick: () => void;
//         variant?: 'default' | 'outline' | 'ghost';
//     }[];
//     className?: string;
// }
//
// const Card: React.FC<CardProps> = ({
//     title,
//     description,
//     image,
//     actions,
//     className,
// }) => {
//     return (
//         <Card
//             className={cn('w-full max-w-sm rounded-2xl shadow-lg', className)}
//         >
//             {image && (
//                 <div className="h-48 w-full overflow-hidden rounded-t-2xl">
//                     <img
//                         src={image}
//                         alt={title}
//                         className="h-full w-full object-cover"
//                     />
//                 </div>
//             )}
//             <CardHeader>
//                 <h2 className="text-xl font-semibold">{title}</h2>
//             </CardHeader>
//             {description && (
//                 <CardContent>
//                     <p className="text-gray-600 dark:text-gray-300">
//                         {description}
//                     </p>
//                 </CardContent>
//             )}
//             {actions && actions.length > 0 && (
//                 <CardFooter className="flex gap-2">
//                     {actions.map((action, index) => (
//                         <Button
//                             key={index}
//                             variant={action.variant || 'default'}
//                             onClick={action.onClick}
//                         >
//                             {action.label}
//                         </Button>
//                     ))}
//                 </CardFooter>
//             )}
//         </Card>
//     );
// };
//
// export default Card;
