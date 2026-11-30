export default function StepFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-md flex-col gap-3 border-t bg-background/95 px-6 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-4 backdrop-blur">
      {children}
    </div>
  )
}